# TF-IDF + Logistic Regression Baseline

## Experiment

- Baseline: combined word and `char_wb` TF-IDF features with balanced logistic regression.
- The frozen train/test assignments were used unchanged for random (diagnostic), document-disjoint (primary), and chronological-within-authority splits.
- All frozen training rows were used, including pseudo-labelled training rows. Test metrics use only rows whose `label_source` is not `model_pseudo_label`.
- Hyperparameters were selected using human-labelled rows in a grouped validation set carved from the training side; Class 2 recall was primary and macro-F1 broke ties.
- Probabilities and predictions for every test row are in the split-specific CSVs; pseudo-labelled test rows are included there but excluded from metrics.

## Results

| Split | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) | Accuracy delta vs random | Macro-F1 delta vs random | Class 2 recall delta vs random |
|---|---:|---:|---:|---:|---:|---:|---:|
| random | 430 | 0.940 (0.917, 0.961) | 0.940 (0.916, 0.961) | 0.980 (0.959, 0.995) | — | — | - |
| document | 405 | 0.936 (0.910, 0.960) | 0.935 (0.908, 0.960) | 0.960 (0.933, 0.986) | -0.004 | -0.004 | -0.020 |
| chronological | 413 | 0.923 (0.891, 0.953) | 0.922 (0.890, 0.953) | 0.917 (0.877, 0.953) | -0.017 | -0.017 | -0.063 |

Deltas are the split estimate minus the random-split estimate, in metric points; the random split is diagnostic and the document-disjoint split is primary.

## Frozen split caveats

- 68 undated Sindh documents (249 rows) are assigned to chronological training in the frozen file; they were retained as assigned.
- 7 `group_id` template groups cross chronological train/test (2215, 2230, 4214, 4518, 4786, 4899, 4964); assignments were not revised.
- Leave-one-source-out evaluation is intentionally out of scope for this baseline and is reserved for the later all-model comparison.

## Reproducibility

- Fixed random seed: 20261204; validation seeds begin at 20261204 and use the first deterministic group carve-out containing both human-labelled classes.
- Bootstrap: 2000 document-grouped resamples per split; seeds are recorded in `metrics.json`.
- Runtime versions: Python 3.13.3, NumPy 2.5.3, scikit-learn 1.7.0.

Detailed per-class metrics, confusion matrices, confidence intervals, tuning results, counts, and split-side-by-side comparisons are in `metrics.json`.
