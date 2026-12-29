# Installing Python for BIOS 534

*Machine Learning · Rollins School of Public Health, Emory University*

The course uses two conda environments, built from files in this folder:

| Environment | File | Used for |
|---|---|---|
| `bios534` | `environment.yml` | every notebook except the two below |
| `bios534-nlp` | `environment-nlp.yml` | `nlp.ipynb` and `protein_language_models.ipynb` |

The NLP libraries (spaCy, transformers, gensim) are kept separate because they
tend to clash with the versions the rest of the course needs.

conda installs Python itself; every package is then installed with **pip**, which is how
PyTorch is distributed. Keeping all packages on pip avoids a crash that happens on Macs
when pip's PyTorch is mixed with conda's scientific packages (see Troubleshooting).

---

## 1. Install Miniforge (once)

Miniforge is a small installer for conda that uses conda-forge by default.

### macOS

1. Open **Terminal**.
2. Run:
   ```bash
   curl -L -O "https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-$(uname)-$(uname -m).sh"
   bash Miniforge3-$(uname)-$(uname -m).sh
   ```
3. Press Enter to page through the license, type `yes` to accept, accept the default
   location, and answer `yes` when asked to initialize conda.
4. **Close Terminal and open a new one.** Your prompt should now start with `(base)`.

### Windows

1. Download `Miniforge3-Windows-x86_64.exe` from
   <https://github.com/conda-forge/miniforge/releases/latest>.
2. Run it. Choose **Just Me** and keep the default options.
3. From the Start menu open **Miniforge Prompt**. Use this prompt (not the regular
   Command Prompt or PowerShell) for every command below.

### Check it worked

```bash
conda --version
```

> **Already have Anaconda or Miniconda?** You can use it instead of Miniforge; the
> steps below are the same.

---

## 2. Create the course environments (once)

In the terminal (Windows: Miniforge Prompt), go to the course folder, i.e. the folder
that contains `environment.yml`:

```bash
cd path/to/bios_534
```

Then:

```bash
conda env create -f environment.yml
conda env create -f environment-nlp.yml
```

Each takes a few minutes and downloads around 1–2 GB.

Register the NLP environment with Jupyter so you can pick it from inside JupyterLab:

```bash
conda activate bios534-nlp
python -m ipykernel install --user --name bios534-nlp --display-name "Python (bios534-nlp)"
conda deactivate
```

---

## 3. Start Jupyter (every class)

```bash
cd path/to/bios_534
conda activate bios534
jupyter lab
```

JupyterLab opens in your browser. Notebooks use the `bios534` environment by default.

For `nlp.ipynb` and `protein_language_models.ipynb`, open the notebook and choose
**Kernel → Change Kernel… → Python (bios534-nlp)**.

> **Always start Jupyter from inside the course folder.** The notebooks read files
> from `data/` and `images/` relative to that folder.

---

## Updating an environment

If the environment file changes during the semester (we'll tell you), update in place:

```bash
conda env update -f environment.yml --prune
```

## Starting over

If an environment gets into a bad state, delete it and create it again:

```bash
conda deactivate
conda env remove -n bios534
conda env create -f environment.yml
```

---

## Troubleshooting

### `conda: command not found` (macOS)

Open a new terminal window. If it still fails, run `~/miniforge3/bin/conda init`
and open a new terminal.

### `EnvironmentFileNotFound`

You're not in the course folder. `cd` into the folder that contains `environment.yml`.

### `CondaValueError: prefix already exists`

You already have an environment with that name. Update it instead
(`conda env update -f environment.yml --prune`) or remove it first (see above).

### A notebook can't find `data/...` or a picture doesn't show

Jupyter was started outside the course folder. Quit it, `cd` into `bios_534`, and
start it again.

### `ImportError: cannot import name '_is_pandas_df'` when importing `imblearn` (CH_7)

Your imbalanced-learn is older than your scikit-learn. Fix:
```bash
conda activate bios534
python -m pip install "imbalanced-learn>=0.14"
```

### `ProfileReport` fails with `'float' object has no attribute 'ndim'` (CH_7, CH_11)

Your ydata-profiling is too old for your numpy/scipy. Fix:
```bash
conda activate bios534
python -m pip install "ydata-profiling>=4.18"
```

### `ModuleNotFoundError: No module named 'pkg_resources'` (CH_7, CH_11)

ydata-profiling still uses a piece of `setuptools` that newer versions removed. Fix:
```bash
conda activate bios534
python -m pip install "setuptools<81"
```

### `OMP: Error #15: Initializing libomp.dylib, but found libomp.dylib already initialized` (Mac)

PyTorch from pip was installed into an environment whose other packages came from
conda. Each brings its own copy of the OpenMP library and they collide. Don't fix this
with `KMP_DUPLICATE_LIB_OK=TRUE`, which can give wrong results. Instead rebuild the
environment from the course file, which installs everything with pip:
```bash
conda deactivate
conda env remove -n bios534
conda env create -f environment.yml
```

### Installing an extra package

Use pip inside the activated environment, not `conda install`:
```bash
conda activate bios534
python -m pip install <package>
```

See [KNOWN_ISSUES.md](KNOWN_ISSUES.md) for other things you might run into.
