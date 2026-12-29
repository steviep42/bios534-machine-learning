const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  ExternalHyperlink, convertInchesToTwip,
} = require("docx");

const BODY = "Calibri";
const HEAD = "Arial";
const MONO = "Consolas";
const ACCENT = "1F4E79";   // deep blue
const CODEBG = "F2F3F5";
const RULE = "C8CDD3";

/* ---------- inline markup: `code`, **bold**, plain ---------- */
function runs(text, opts = {}) {
  const base = { font: BODY, size: 22, ...opts };
  const out = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(new TextRun({ ...base, text: text.slice(last, m.index) }));
    const tok = m[0];
    if (tok.startsWith("`")) {
      out.push(new TextRun({ ...base, text: tok.slice(1, -1), font: MONO, size: 20, color: "A3246B" }));
    } else {
      out.push(new TextRun({ ...base, text: tok.slice(2, -2), bold: true }));
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(new TextRun({ ...base, text: text.slice(last) }));
  return out.length ? out : [new TextRun({ ...base, text: "" })];
}

const p = (text, o = {}) =>
  new Paragraph({ children: runs(text, o.run || {}), spacing: { after: 140, line: 276 }, ...o.para });

/* ---------- code block ---------- */
function code(lines) {
  return lines.map((ln, i) => new Paragraph({
    children: [new TextRun({ text: ln || " ", font: MONO, size: 19 })],
    shading: { type: ShadingType.CLEAR, fill: CODEBG, color: "auto" },
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0, line: 252 },
    indent: { left: convertInchesToTwip(0.22), right: convertInchesToTwip(0.12) },
    border: {
      left: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 },
      ...(i === 0 ? { top: { style: BorderStyle.SINGLE, size: 2, color: CODEBG, space: 4 } } : {}),
      ...(i === lines.length - 1 ? { bottom: { style: BorderStyle.SINGLE, size: 2, color: CODEBG, space: 4 } } : {}),
    },
  }));
}

/* ---------- numbered / bullet steps ---------- */
const step = (text, ref, level = 0) => new Paragraph({
  children: runs(text),
  numbering: { reference: ref, level },
  spacing: { after: 100, line: 276 },
});

/* ---------- callout box ---------- */
function callout(lines) {
  return lines.map((ln, i) => new Paragraph({
    children: runs(ln),
    shading: { type: ShadingType.CLEAR, fill: "FFF8E1", color: "auto" },
    spacing: { before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 180 : 60, line: 276 },
    indent: { left: convertInchesToTwip(0.22), right: convertInchesToTwip(0.15) },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: "E0A800", space: 8 } },
  }));
}

/* ---------- troubleshooting entry ---------- */
function trouble(title, body, cmd) {
  const out = [new Paragraph({
    children: runs(title, {}).map(r => r),
    spacing: { before: 200, after: 60, line: 276 },
    keepNext: true,
  })];
  if (body) out.push(p(body, { para: { spacing: { after: cmd ? 80 : 160, line: 276 } } }));
  if (cmd) out.push(...code(cmd));
  return out;
}

const h1 = (t) => new Paragraph({ text: t, heading: HeadingLevel.HEADING_1 });
const h2 = (t) => new Paragraph({ text: t, heading: HeadingLevel.HEADING_2 });

/* ---------- environments table ---------- */
const COLS = [2100, 2700, 4560];
const cell = (text, { bold = false, fill = null } = {}) => new TableCell({
  width: { size: 0, type: WidthType.DXA },
  shading: fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
  margins: { top: 90, bottom: 90, left: 120, right: 120 },
  children: [new Paragraph({
    children: bold
      ? [new TextRun({ text, font: HEAD, size: 20, bold: true, color: "FFFFFF" })]
      : runs(text, { size: 20 }),
    spacing: { after: 0, line: 252 },
  })],
});

const envTable = new Table({
  columnWidths: COLS,
  width: { size: COLS.reduce((a, b) => a + b, 0), type: WidthType.DXA },
  borders: {
    top: { style: BorderStyle.SINGLE, size: 2, color: RULE },
    bottom: { style: BorderStyle.SINGLE, size: 2, color: RULE },
    left: { style: BorderStyle.SINGLE, size: 2, color: RULE },
    right: { style: BorderStyle.SINGLE, size: 2, color: RULE },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: RULE },
    insideVertical: { style: BorderStyle.SINGLE, size: 2, color: RULE },
  },
  rows: [
    new TableRow({
      tableHeader: true,
      children: [
        cell("Environment", { bold: true, fill: ACCENT }),
        cell("File", { bold: true, fill: ACCENT }),
        cell("Used for", { bold: true, fill: ACCENT }),
      ],
    }),
    new TableRow({
      children: [
        cell("`bios534`"), cell("`environment.yml`"), cell("every notebook except the two below"),
      ],
    }),
    new TableRow({
      children: [
        cell("`bios534-nlp`", { fill: "F7F9FB" }),
        cell("`environment-nlp.yml`", { fill: "F7F9FB" }),
        cell("`nlp.ipynb` and `protein_language_models.ipynb`", { fill: "F7F9FB" }),
      ],
    }),
  ],
});

/* ================= document body ================= */
const children = [
  new Paragraph({
    children: [new TextRun({ text: "Installing Python for BIOS 534", font: HEAD, size: 40, bold: true, color: ACCENT })],
    spacing: { after: 80 },
  }),
  new Paragraph({
    children: [new TextRun({ text: "Machine Learning · Rollins School of Public Health, Emory University", font: BODY, size: 21, color: "5A6672" })],
    spacing: { after: 100 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: ACCENT, space: 8 } },
  }),
  new Paragraph({ text: "", spacing: { after: 160 } }),

  p("The course uses two conda environments, built from files in the course folder:"),
  envTable,
  new Paragraph({ text: "", spacing: { after: 160 } }),
  p("The NLP libraries (spaCy, transformers, gensim) are kept separate because they tend to clash with the versions the rest of the course needs."),
  p("conda installs Python itself; every package is then installed with **pip**, which is how PyTorch is distributed. Keeping all packages on pip avoids a crash that happens on Macs when pip's PyTorch is mixed with conda's scientific packages (see Troubleshooting)."),

  h1("1. Install Miniforge (once)"),
  p("Miniforge is a small installer for conda that uses conda-forge by default."),

  h2("macOS"),
  step("Open **Terminal**.", "mac"),
  step("Run the two commands below:", "mac"),
  ...code([
    'curl -L -O "https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-$(uname)-$(uname -m).sh"',
    "bash Miniforge3-$(uname)-$(uname -m).sh",
  ]),
  step("Press Enter to page through the license, type `yes` to accept, accept the default location, and answer `yes` when asked to initialize conda.", "mac"),
  step("**Close Terminal and open a new one.** Your prompt should now start with `(base)`.", "mac"),

  h2("Windows"),
  new Paragraph({
    children: [
      ...runs("Download `Miniforge3-Windows-x86_64.exe` from the Miniforge releases page: "),
      new ExternalHyperlink({
        link: "https://github.com/conda-forge/miniforge/releases/latest",
        children: [new TextRun({
          text: "github.com/conda-forge/miniforge/releases/latest",
          font: BODY, size: 22, color: "0563C1", underline: {},
        })],
      }),
    ],
    numbering: { reference: "win", level: 0 },
    spacing: { after: 100, line: 276 },
  }),
  step("Run it. Choose **Just Me** and keep the default options.", "win"),
  step("From the Start menu open **Miniforge Prompt**. Use this prompt (not the regular Command Prompt or PowerShell) for every command in this document.", "win"),

  h2("Check it worked"),
  ...code(["conda --version"]),
  ...callout(["**Already have Anaconda or Miniconda?** You can use it instead of Miniforge; the steps below are the same."]),

  h1("2. Create the course environments (once)"),
  p("In the terminal (Windows: Miniforge Prompt), go to the course folder, i.e. the folder that contains `environment.yml`:"),
  ...code(["cd path/to/bios_534"]),
  p("Then:"),
  ...code(["conda env create -f environment.yml", "conda env create -f environment-nlp.yml"]),
  p("Each takes a few minutes and downloads around 1–2 GB."),
  p("Register the NLP environment with Jupyter so you can pick it from inside JupyterLab:"),
  ...code([
    "conda activate bios534-nlp",
    'python -m ipykernel install --user --name bios534-nlp --display-name "Python (bios534-nlp)"',
    "conda deactivate",
  ]),

  h1("3. Start Jupyter (every class)"),
  ...code(["cd path/to/bios_534", "conda activate bios534", "jupyter lab"]),
  p("JupyterLab opens in your browser. Notebooks use the `bios534` environment by default."),
  p("For `nlp.ipynb` and `protein_language_models.ipynb`, open the notebook and choose **Kernel → Change Kernel… → Python (bios534-nlp)**."),
  ...callout(["Always start Jupyter from inside the course folder. The notebooks read files from `data/` and `images/` relative to that folder."]),

  h1("Updating an environment"),
  p("If the environment file changes during the semester (we'll tell you), update in place:"),
  ...code(["conda env update -f environment.yml --prune"]),

  h1("Starting over"),
  p("If an environment gets into a bad state, delete it and create it again:"),
  ...code(["conda deactivate", "conda env remove -n bios534", "conda env create -f environment.yml"]),

  h1("Troubleshooting"),
  ...trouble("`conda: command not found` (macOS)",
    "Open a new terminal window. If it still fails, run `~/miniforge3/bin/conda init` and open a new terminal."),
  ...trouble("`EnvironmentFileNotFound`",
    "You're not in the course folder. `cd` into the folder that contains `environment.yml`."),
  ...trouble("`CondaValueError: prefix already exists`",
    "You already have an environment with that name. Update it instead (`conda env update -f environment.yml --prune`) or remove it first (see Starting over)."),
  ...trouble("A notebook can't find `data/...` or a picture doesn't show",
    "Jupyter was started outside the course folder. Quit it, `cd` into `bios_534`, and start it again."),
  ...trouble("`ImportError: cannot import name '_is_pandas_df'` when importing `imblearn` (CH_7)",
    "Your imbalanced-learn is older than your scikit-learn. Fix:",
    ["conda activate bios534", 'python -m pip install "imbalanced-learn>=0.14"']),
  ...trouble("`ProfileReport` fails with `'float' object has no attribute 'ndim'` (CH_7, CH_11)",
    "Your ydata-profiling is too old for your numpy/scipy. Fix:",
    ["conda activate bios534", 'python -m pip install "ydata-profiling>=4.18"']),
  ...trouble("`ModuleNotFoundError: No module named 'pkg_resources'` (CH_7, CH_11)",
    "ydata-profiling still uses a piece of `setuptools` that newer versions removed. Fix:",
    ["conda activate bios534", 'python -m pip install "setuptools<81"']),
  ...trouble("`OMP: Error #15: Initializing libomp.dylib, but found libomp.dylib already initialized` (Mac)",
    "PyTorch from pip was installed into an environment whose other packages came from conda. Each brings its own copy of the OpenMP library and they collide. Don't fix this with `KMP_DUPLICATE_LIB_OK=TRUE`, which can give wrong results. Instead rebuild the environment from the course file, which installs everything with pip:",
    ["conda deactivate", "conda env remove -n bios534", "conda env create -f environment.yml"]),
  ...trouble("Installing an extra package",
    "Use pip inside the activated environment, not `conda install`:",
    ["conda activate bios534", "python -m pip install <package>"]),

  new Paragraph({
    children: [
      ...runs("See "),
      new TextRun({ text: "KNOWN_ISSUES.md", font: MONO, size: 20, color: "A3246B" }),
      ...runs(" in the course folder for other things you might run into."),
    ],
    spacing: { before: 280, after: 0, line: 276 },
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: RULE, space: 10 } },
  }),
];

const doc = new Document({
  creator: "BIOS 534",
  title: "Installing Python for BIOS 534",
  description: "Setup instructions for the BIOS 534 course environments",
  styles: {
    default: {
      document: { run: { font: BODY, size: 22, color: "1A1A1A" } },
      heading1: {
        run: { font: HEAD, size: 28, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 360, after: 140 }, keepNext: true },
      },
      heading2: {
        run: { font: HEAD, size: 23, bold: true, color: "2E2E2E" },
        paragraph: { spacing: { before: 240, after: 100 }, keepNext: true },
      },
    },
  },
  numbering: {
    config: [
      { reference: "mac", levels: [{ level: 0, format: "decimal", text: "%1.", alignment: AlignmentType.START,
        style: { paragraph: { indent: { left: 460, hanging: 280 } } } }] },
      { reference: "win", levels: [{ level: 0, format: "decimal", text: "%1.", alignment: AlignmentType.START,
        style: { paragraph: { indent: { left: 460, hanging: 280 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 },
      },
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(process.argv[2], buf);
  console.log("wrote", process.argv[2]);
});
