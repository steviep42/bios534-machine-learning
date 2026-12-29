# BIOS 534

Hello. This material is in support of the BIOS 534 class which takes place
yearly at Emory University in the Rollins School of Public Health.

## Getting the course materials

Either way works. Pick one.

**With git (recommended)**

```bash
git clone <repo-url>
cd bios_534
```

**Without git:** on the GitHub page click **Code → Download ZIP**, then unzip it.

Keep the folder structure as it is. The notebooks load data from `data/` and
pictures from `images/` using paths relative to the notebook. Open the notebooks
from inside this folder, or they won't find their files.

## Getting updates

Lecture notebooks are sometimes updated during the semester.

- **git users:** `git pull` inside the folder.
- **ZIP users:** download the ZIP again.

**Work in a copy.** Before you change a lecture notebook, duplicate it (e.g.
`my_CH_5_scikitlearn.ipynb`) and edit the copy. `git pull` (or a fresh download)
then won't conflict with, or overwrite, your work.

## Setting up Python

Install [Miniforge](https://github.com/conda-forge/miniforge), then from this folder:

```bash
conda env create -f environment.yml          # main environment: bios534
conda env create -f environment-nlp.yml      # only for nlp.ipynb: bios534-nlp

conda activate bios534
jupyter lab
```

Step-by-step instructions for macOS and Windows, and fixes for common
problems, are in **[INSTALL.md](INSTALL.md)**. Problems we already know about
are listed in **[KNOWN_ISSUES.md](KNOWN_ISSUES.md)**.

## Lectures

| # | Notebook | Topic | Environment |
|---|---|---|---|
| 0 | `CH_0_DF.ipynb` | Key data structures (pandas) | bios534 |
| 1–2 | `CH_1_2_Predictive.ipynb` | Predictive learning in Python | bios534 |
| 3 | `CH_3_Motivating_Example.ipynb` | A motivating example | bios534 |
| 4 | `CH_4_Train_Test_Crossfold.ipynb` | Train/test data, cross-fold validation | bios534 |
| 5 | `CH_5_scikitlearn.ipynb` | The scikit-learn package | bios534 |
| 6 | `CH_6_Classification_Problems.ipynb` | Classification problems | bios534 |
| 7 | `CH_7_Example_Classification.ipynb` | Classification example | bios534 |
| 8 | `CH_8_Decision_Trees.ipynb` | Decision trees | bios534 |
| 9 | `CH_9_Comparing_Models.ipynb` | Comparing models | bios534 |
| 11 | `CH_11_Pre_Processing.ipynb` | Data pre-processing | bios534 |
| | `correlations_expanded.ipynb` | Correlations and multicollinearity | bios534 |
| | `BIAS_Variance_Tradeoff.ipynb` | Bias–variance tradeoff | bios534 |
| | `pca.ipynb` | Principal components analysis | bios534 |
| | `torch_regression.ipynb` | PyTorch and regression | bios534 |
| | `Convolutional_Neural_Networks.ipynb` | Applied neural networks and CNNs | bios534 |
| | `BIOS_534_nn_from_scratch.ipynb` | Building neural networks from scratch | bios534 |
| | `nlp.ipynb` | Intro to natural language processing | **bios534-nlp** |
| | `protein_language_models.ipynb` | Protein language models (ESM-2), embeddings | **bios534-nlp** |
| | `Lecture_16_Supplement.ipynb` | Lecture 16 supplement | bios534 |

### Notebooks that need an internet connection

Every dataset the lectures use is in `data/`. These parts go online on purpose, because
fetching data from the web and from APIs is part of what they teach:

- `nlp.ipynb`: downloads a speech from millercenter.org, queries the OMDb API, and lets
  NLTK download the word lists and models it needs (as it would in real work).
- `protein_language_models.ipynb`: downloads two models from Hugging Face on the first
  run (about 220 MB), then works offline.
- `CH_0_DF.ipynb`: one example queries the Datamuse words API.
- `Convolutional_Neural_Networks.ipynb`, `BIOS_534_nn_from_scratch.ipynb`: download
  MNIST/CIFAR into `data/` the first time (large; these downloads are ignored by git).

## Folder layout

```
data/       datasets used by the notebooks
images/     figures shown in the notebooks
tools/      helper scripts (not needed to run the lectures)
```

Material from earlier years that is no longer taught lives in the archived
course repository: <https://github.com/steviep42/bios_534>.
