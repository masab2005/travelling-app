# BGE + Logistic Regression Experiment

## Protocol

- Frozen encoder: `BAAI/bge-base-en-v1.5` at revision `a5beb1e3e68b9ab74eb54cfd186867f64f240e1a`; only logistic regression was trained.
- Raw segment text was embedded as-is with no retrieval instruction prefix; L2 normalization was enabled.
- The frozen random (diagnostic), document-disjoint (primary), and chronological-within-authority assignments were used unchanged.
- All frozen training rows, including pseudo-labelled rows, were used. Test metrics use only rows whose `label_source` is not `model_pseudo_label`.
- C was selected on grouped validation using Class 2 recall, then macro-F1 as tie-break; test rows were not used for tuning.
- Predictions are saved for every test row, including pseudo-labelled rows; those rows are excluded from reported test metrics.

## BGE results by split

| Split | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) | Accuracy delta vs random | Macro-F1 delta vs random | Class 2 recall delta vs random |
|---|---:|---:|---:|---:|---:|---:|---:|
| random | 430 | 0.905 (0.877, 0.932) | 0.905 (0.877, 0.932) | 0.970 (0.945, 0.990) | - | - | - |
| document | 405 | 0.946 (0.924, 0.967) | 0.945 (0.922, 0.966) | 0.994 (0.981, 1.000) | +0.041 | +0.041 | +0.024 |
| chronological | 413 | 0.966 (0.948, 0.983) | 0.966 (0.948, 0.983) | 0.972 (0.950, 0.991) | +0.061 | +0.061 | +0.002 |

## Comparison with TF-IDF + Logistic Regression

| Split | Metric | TF-IDF + logistic regression | BGE + logistic regression | BGE minus baseline |
|---|---|---:|---:|---:|
| random | Accuracy | 0.940 | 0.905 | -0.035 |
| random | Macro-F1 | 0.940 | 0.905 | -0.035 |
| random | Class 2 recall | 0.980 | 0.970 | -0.010 |
| document | Accuracy | 0.936 | 0.946 | +0.010 |
| document | Macro-F1 | 0.935 | 0.945 | +0.010 |
| document | Class 2 recall | 0.960 | 0.994 | +0.034 |
| chronological | Accuracy | 0.923 | 0.966 | +0.044 |
| chronological | Macro-F1 | 0.922 | 0.966 | +0.044 |
| chronological | Class 2 recall | 0.917 | 0.972 | +0.055 |

Comparison uses the same frozen test rows and metric definitions. Deltas are BGE estimates minus baseline estimates.

## Frozen split caveats

- 68 undated Sindh documents (249 rows) remain assigned to chronological training.
- 7 `group_id` template groups cross chronological train/test (2215, 2230, 4214, 4518, 4786, 4899, 4964); the frozen assignments were not changed.
- Leave-one-source-out evaluation is intentionally out of scope for this model comparison.

## Reproducibility

- Seeds match the baseline: random `20261204`, logistic regression `20261205`, and bootstrap base `20261206`.
- Bootstrap: 2000 document-grouped resamples per split; split-specific seeds are in `metrics.json`.
- Embedding cache: `bge_base_en_v1_5_embeddings.npz` with provenance in `embedding_cache_manifest.json`.
- Runtime versions: Python 3.13.3, Sentence-Transformers 5.4.1, PyTorch 2.9.1+cpu, NumPy 2.5.3, scikit-learn 1.7.0.

Per-class metrics, confusion matrices, confidence intervals, tuning records, and comparison values are in `metrics.json`.
