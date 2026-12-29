/*
 * Build INSTALL.docx from INSTALL.md.
 *
 * INSTALL.md is the source of truth. Edit it, then regenerate the Word copy:
 *
 *     cd tools
 *     npm install docx        # once
 *     node make_install_docx.js
 *
 * By default it reads ../INSTALL.md and writes ../INSTALL.docx. Both can be
 * overridden:  node make_install_docx.js <input.md> <output.docx>
 *
 * The Markdown it understands is the subset INSTALL.md uses: headings, fenced
 * code blocks, pipe tables, blockquotes (rendered as callout boxes), ordered and
 * unordered lists, horizontal rules, and inline `code`, **bold**, <autolinks>
 * and [text](url).
 */

const fs = require("fs");
const path = require("path");

let docx;
try {
  docx = require("docx");
} catch (err) {
  console.error("The 'docx' package is not installed. Run:\n\n    cd tools && npm install docx\n");
  process.exit(1);
}

const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  ExternalHyperlink, convertInchesToTwip,
} = docx;

const IN = process.argv[2] || path.join(__dirname, "..", "INSTALL.md");
const OUT = process.argv[3] || path.join(__dirname, "..", "INSTALL.docx");

/* The one piece of text that is not in the Markdown: the cover line under the title. */
const SUBTITLE = "Machine Learning · Rollins School of Public Health, Emory University";

const BODY = "Calibri";
const HEAD = "Arial";
const MONO = "Consolas";
const ACCENT = "1F4E79";   // deep blue
const CODEBG = "F2F3F5";
const RULE = "C8CDD3";
const LINK = "0563C1";
const CODEFG = "A3246B";

const TABLE_WIDTH = 9360;  // DXA, fits inside 1" margins on US Letter

/* ============================ Markdown parsing ============================ */

const RE_HEADING = /^(#{1,6})\s+(.*)$/;
const RE_OL = /^(\s*)(\d+)\.\s+(.+)$/;
const RE_UL = /^(\s*)[-*]\s+(.+)$/;
const RE_FENCE = /^\s*```/;
const RE_HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;
const RE_BOLD_ONLY = /^\*\*(.+)\*\*$/;

function parse(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let listRef = null;      // current list's numbering reference, or null
  let listCount = 0;
  let i = 0;

  const endList = () => { listRef = null; };

  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();

    if (t === "") { i++; continue; }

    /* fenced code block (possibly indented inside a list item) */
    if (RE_FENCE.test(line)) {
      const code = [];
      i++;
      while (i < lines.length && !RE_FENCE.test(lines[i])) { code.push(lines[i]); i++; }
      i++;  // closing fence
      const strip = Math.min(...code.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
      blocks.push({ type: "code", lines: code.map(l => l.slice(Number.isFinite(strip) ? strip : 0)) });
      continue;
    }

    /* horizontal rule — used only as a visual separator, headings carry the spacing */
    if (RE_HR.test(line)) { endList(); i++; continue; }

    /* heading */
    const h = line.match(RE_HEADING);
    if (h) {
      endList();
      blocks.push({ type: h[1].length === 1 ? "title" : h[1].length === 2 ? "h1" : "h2", text: h[2].trim() });
      i++;
      continue;
    }

    /* pipe table */
    if (t.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
        if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      endList();
      blocks.push({ type: "table", rows });
      continue;
    }

    /* blockquote → callout box */
    if (t.startsWith(">")) {
      const parts = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        parts.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      endList();
      blocks.push({ type: "callout", text: parts.join(" ").trim() });
      continue;
    }

    /* list item */
    const ol = line.match(RE_OL);
    const ul = line.match(RE_UL);
    if (ol || ul) {
      const ordered = Boolean(ol);
      const text = ordered ? ol[3] : ul[2];
      if (!listRef || (ordered && ol[2] === "1")) listRef = `list${listCount++}`;
      const item = { type: "item", ordered, ref: listRef, text: text.trim() };
      i++;
      // continuation lines: indented, not a new item, not a fence
      while (i < lines.length && /^\s{2,}\S/.test(lines[i])
             && !RE_OL.test(lines[i]) && !RE_UL.test(lines[i]) && !RE_FENCE.test(lines[i])) {
        item.text += " " + lines[i].trim();
        i++;
      }
      blocks.push(item);
      continue;
    }

    /* plain paragraph */
    const para = [];
    while (i < lines.length) {
      const l = lines[i];
      if (l.trim() === "" || RE_HEADING.test(l) || RE_FENCE.test(l) || RE_HR.test(l)
          || l.trim().startsWith("|") || l.trim().startsWith(">")
          || RE_OL.test(l) || RE_UL.test(l)) break;
      para.push(l.trim());
      i++;
    }
    endList();
    // A bold-only first line is a sub-heading, whether or not its body follows on
    // the next line without a blank between (GitHub shows that as a line break).
    const lead = para[0].match(RE_BOLD_ONLY);
    if (lead && !lead[1].includes("**")) {
      blocks.push({ type: "h2", text: lead[1] });
      para.shift();
    }
    if (para.length) blocks.push({ type: "p", text: para.join(" ").trim() });
  }

  return blocks;
}

/* ============================ inline markup ============================ */

/* built fresh on every call: runs() recurses, and a shared /g regex would carry
   its lastIndex into the nested call */
const inlineRe = () => /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|<https?:\/\/[^>\s]+>)/g;

function runs(text, opts = {}) {
  const RE_INLINE = inlineRe();
  const base = { font: BODY, size: 22, ...opts };
  const codeStyle = { ...base, font: MONO, size: Math.max(16, base.size - 2), color: CODEFG };
  const out = [];
  let last = 0, m;

  const link = (label, url) => new ExternalHyperlink({
    link: url,
    children: [new TextRun({ ...base, text: label, color: LINK, underline: {} })],
  });

  while ((m = RE_INLINE.exec(text)) !== null) {
    if (m.index > last) out.push(new TextRun({ ...base, text: text.slice(last, m.index) }));
    const tok = m[0];
    if (tok.startsWith("`")) {
      out.push(new TextRun({ ...codeStyle, text: tok.slice(1, -1) }));
    } else if (tok.startsWith("**")) {
      // parse inside the bold too, so **`code` in bold** keeps its code styling
      out.push(...runs(tok.slice(2, -2), { ...base, bold: true }));
    } else if (tok.startsWith("<")) {
      const url = tok.slice(1, -1);
      out.push(link(url.replace(/^https?:\/\//, ""), url));
    } else {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      // only real URLs become hyperlinks; a relative link to another file in the
      // repository is meaningless in a downloaded Word document
      if (/^https?:\/\//.test(mm[2])) out.push(link(mm[1], mm[2]));
      else out.push(new TextRun({ ...codeStyle, text: mm[1] }));
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(new TextRun({ ...base, text: text.slice(last) }));
  return out.length ? out : [new TextRun({ ...base, text: "" })];
}

/* ============================ block rendering ============================ */

const para = (text, extra = {}) =>
  new Paragraph({ children: runs(text), spacing: { after: 140, line: 276 }, ...extra });

function codeBlock(lines) {
  const n = lines.length;
  return lines.map((ln, i) => new Paragraph({
    children: [new TextRun({ text: ln || " ", font: MONO, size: 19 })],
    shading: { type: ShadingType.CLEAR, fill: CODEBG, color: "auto" },
    spacing: { before: i === 0 ? 80 : 0, after: i === n - 1 ? 160 : 0, line: 252 },
    indent: { left: convertInchesToTwip(0.22), right: convertInchesToTwip(0.12) },
    border: {
      left: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 6 },
      ...(i === 0 ? { top: { style: BorderStyle.SINGLE, size: 2, color: CODEBG, space: 4 } } : {}),
      ...(i === n - 1 ? { bottom: { style: BorderStyle.SINGLE, size: 2, color: CODEBG, space: 4 } } : {}),
    },
  }));
}

const calloutBlock = (text) => new Paragraph({
  children: runs(text),
  shading: { type: ShadingType.CLEAR, fill: "FFF8E1", color: "auto" },
  spacing: { before: 120, after: 180, line: 276 },
  indent: { left: convertInchesToTwip(0.22), right: convertInchesToTwip(0.15) },
  border: { left: { style: BorderStyle.SINGLE, size: 18, color: "E0A800", space: 8 } },
});

const item = (b) => new Paragraph({
  children: runs(b.text),
  numbering: { reference: b.ref, level: 0 },
  spacing: { after: 100, line: 276 },
});

const heading1 = (text) => new Paragraph({
  children: runs(text, { font: HEAD, size: 28, bold: true, color: ACCENT }),
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 360, after: 140 },
  keepNext: true,
});

const heading2 = (text) => new Paragraph({
  children: runs(text, { font: HEAD, size: 23, bold: true, color: "2E2E2E" }),
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 240, after: 100 },
  keepNext: true,
});

function tableBlock(rows) {
  const ncol = rows[0].length;
  // give each column a share of the width proportional to its longest cell
  const widest = Array.from({ length: ncol }, (_, c) =>
    Math.max(...rows.map(r => (r[c] || "").length)));
  const total = widest.reduce((a, b) => a + b, 0) || ncol;
  let cols = widest.map(w => Math.max(1100, Math.round((w / total) * TABLE_WIDTH)));
  const drift = TABLE_WIDTH - cols.reduce((a, b) => a + b, 0);
  cols[cols.length - 1] += drift;  // make the widths sum exactly

  const cell = (text, { header = false, fill = null } = {}) => new TableCell({
    width: { size: 0, type: WidthType.DXA },
    shading: fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
    margins: { top: 90, bottom: 90, left: 120, right: 120 },
    children: [new Paragraph({
      children: header
        ? [new TextRun({ text, font: HEAD, size: 20, bold: true, color: "FFFFFF" })]
        : runs(text, { size: 20 }),
      spacing: { after: 0, line: 252 },
    })],
  });

  const border = { style: BorderStyle.SINGLE, size: 2, color: RULE };
  return new Table({
    columnWidths: cols,
    width: { size: TABLE_WIDTH, type: WidthType.DXA },
    borders: {
      top: border, bottom: border, left: border, right: border,
      insideHorizontal: border, insideVertical: border,
    },
    rows: rows.map((cells, r) => new TableRow({
      tableHeader: r === 0,
      children: cells.map(c => r === 0
        ? cell(c, { header: true, fill: ACCENT })
        : cell(c, { fill: r % 2 === 0 ? "F7F9FB" : null })),
    })),
  });
}

/* ============================ assemble ============================ */

const blocks = parse(fs.readFileSync(IN, "utf8"));
const titleBlock = blocks.find(b => b.type === "title");
const refs = [...new Set(blocks.filter(b => b.type === "item").map(b => b.ref))];

const children = [];

children.push(
  new Paragraph({
    children: [new TextRun({
      text: titleBlock ? titleBlock.text : "Installing Python for BIOS 534",
      font: HEAD, size: 40, bold: true, color: ACCENT,
    })],
    spacing: { after: 80 },
  }),
  new Paragraph({
    children: [new TextRun({ text: SUBTITLE, font: BODY, size: 21, color: "5A6672" })],
    spacing: { after: 100 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: ACCENT, space: 8 } },
  }),
  new Paragraph({ text: "", spacing: { after: 160 } }),
);

const rest = blocks.filter(b => b.type !== "title");
rest.forEach((b, idx) => {
  const isLast = idx === rest.length - 1;
  switch (b.type) {
    case "h1":      children.push(heading1(b.text)); break;
    case "h2":      children.push(heading2(b.text)); break;
    case "code":    children.push(...codeBlock(b.lines)); break;
    case "callout": children.push(calloutBlock(b.text)); break;
    case "item":    children.push(item(b)); break;
    case "table":
      children.push(tableBlock(b.rows));
      children.push(new Paragraph({ text: "", spacing: { after: 160 } }));
      break;
    default:
      // the closing line gets a rule above it
      children.push(isLast
        ? para(b.text, {
            spacing: { before: 280, after: 0, line: 276 },
            border: { top: { style: BorderStyle.SINGLE, size: 4, color: RULE, space: 10 } },
          })
        : para(b.text));
  }
});

const doc = new Document({
  creator: "BIOS 534",
  title: titleBlock ? titleBlock.text : "Installing Python for BIOS 534",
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
    config: refs.map(reference => ({
      reference,
      levels: [{
        level: 0, format: "decimal", text: "%1.", alignment: AlignmentType.START,
        style: { paragraph: { indent: { left: 460, hanging: 280 } } },
      }],
    })),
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
  fs.writeFileSync(OUT, buf);
  console.log(`wrote ${OUT} from ${IN}`);
});
