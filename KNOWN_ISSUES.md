# Known issues

Last checked: December 2026. Every notebook was run start to finish in fresh
environments built from `environment.yml` and `environment-nlp.yml` on macOS
(Apple Silicon). All run without errors except as noted here.

## ydata-profiling report (CH_7, CH_11)

**Symptom:** the `ProfileReport(...)` cell fails with
`AttributeError: 'float' object has no attribute 'ndim'`, raised inside
`scipy.stats.chisquare`.

**Cause:** an older ydata-profiling (seen with 4.15, alongside numpy 1.24 and
scipy 1.15) that doesn't match the numpy/scipy versions around it. A fresh
environment with ydata-profiling 4.18 runs both reports without error.

**Fix:** ydata-profiling 4.18 or newer, which `environment.yml` now requires.
In an existing environment:
`python -m pip install "ydata-profiling>=4.18"`.

**Heads-up:** importing it now prints a `DeprecationWarning`. The project has been
renamed **fg-data-profiling**, imported as `import data_profiling`. The current package
still works and the warning can be ignored this year. Future versions of these
notebooks should switch to:

```python
from data_profiling import ProfileReport   # pip install fg-data-profiling
```

ydata-profiling 4.18 also still imports `pkg_resources`, which `setuptools` 81 and later
removed (`ModuleNotFoundError: No module named 'pkg_resources'`). `environment.yml` pins
`setuptools<81` for this.

The cell writes `output.html` into the course folder; git ignores that file.

## PyTorch and conda (macOS)

**Symptom:** `import torch` aborts with `OMP: Error #15: Initializing libomp.dylib, but
found libomp.dylib already initialized`, often depending on what was imported first.

**Cause:** PyTorch now ships only through pip, and its macOS wheel bundles its own
OpenMP library (`libomp`). conda-forge's numpy, scikit-learn and xgboost link to
conda's `libomp`. In one environment both copies load and the OpenMP runtime aborts.
This was reproduced with torch 2.16 from pip next to conda-forge packages.

**Fix:** the environment files install Python from conda and *all* packages from pip,
so only pip wheels (which are built to coexist) are present. Don't add packages with
`conda install` to these environments; use `python -m pip install`.

## SMOTE (CH_7)

**Symptom:** `from imblearn.over_sampling import SMOTE` fails with
`ImportError: cannot import name '_is_pandas_df' from 'sklearn.utils.validation'`.
The cells after it then fail with `NameError` (`X_res`, `y_res`).

**Cause:** imbalanced-learn 0.13 (or older) installed alongside scikit-learn 1.7+.
imbalanced-learn imports a private scikit-learn helper that was removed. Usually
this happens when scikit-learn is upgraded on its own in an older environment.

**Fix:** imbalanced-learn 0.14 or newer, which `environment.yml` now requires.
In an existing environment:
`python -m pip install "imbalanced-learn>=0.14"`.

## Packages in ~/.local shadow the environment (macOS/Linux)

**Symptom:** an environment built from `environment.yml` works on the machine that
built it but fails for someone else with `ModuleNotFoundError` for a package nobody
asked for directly - `regex`, for instance, when importing `transformers`.

**Cause:** pip treats packages in the personal `~/.local/lib/python3.X/site-packages`
directory as already installed and skips them, so they never get written into the
environment. Anyone without that personal copy gets the error.

**Fix:** build environments with user packages excluded:
```bash
PYTHONNOUSERSITE=1 conda env create -f environment.yml
```
To check whether a machine has any such packages: `ls ~/.local/lib/python3.*/site-packages`.

## Convolutional_Neural_Networks.ipynb (handled separately)

This notebook is not covered by the end-to-end test. On a laptop CPU one training
cell runs longer than 15 minutes, so it was stopped there. The cells before it work.
It also downloads MNIST/CIFAR into `data/` the first time it runs (git ignores
these downloads). The instructor provides separate guidance for running it.

## Expected errors

- **CH_0_DF, cell 157:** `a.boxplot()` raises `AttributeError: 'numpy.ndarray'
  object has no attribute 'boxplot'`. This is intentional. The comment above it
  explains that it only works when `a` is a DataFrame.

## Missing pictures

- **BIOS_534_nn_from_scratch.ipynb:** the MLP and CNN architecture diagrams
  (`images/MLP.png`, `images/CNN.png`) are not in the repository yet; the notebook
  shows a TODO note in their place.

## protein_language_models.ipynb

Runs cleanly in `bios534-nlp`. Notes for teaching:

- It downloads `all-MiniLM-L6-v2` and `facebook/esm2_t12_35M_UR50D` from Hugging Face
  on first run (about 220 MB total), cached under `~/.cache/huggingface`. Ask students
  to run the notebook once before class if the room's network is slow.
- The model choice is deliberate: ESM-2 35M predicts a masked residue correctly about
  60% of the time, the 8M version only about 15%, and the 8M version misses the
  conserved zinc-binding histidines that make the demonstration work. Larger ESM-2
  models are better still but are too big for a classroom laptop.
- The classification result (section 8) uses 22 proteins and 480 features. It is a
  demonstration, not evidence; the notebook says so.
