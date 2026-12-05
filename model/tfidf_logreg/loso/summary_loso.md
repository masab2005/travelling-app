# TF-IDF + Logistic Regression LOSO Results

LOSO is exploratory. Results are reported separately for each held-out authority; no pooled or aggregate score is calculated.

- Word and char_wb TF-IDF ranges and logistic-regression C were tuned per fold.
- Metrics use only test rows whose `label_source` is not `model_pseudo_label`; predictions are saved for every test row.
- Confidence intervals are 95% document-grouped percentile bootstrap intervals with 2,000 resamples.

| Held-out authority | Test rows | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) |
|---|---:|---:|---:|---:|---:|
| NDMA | 2139 | 919 | 0.880 (0.854, 0.905) | 0.879 (0.852, 0.903) | 0.920 (0.890, 0.947) |
| Sindh | 2547 | 890 | 0.813 (0.784, 0.841) | 0.807 (0.776, 0.834) | 0.665 (0.611, 0.714) |
| KP | 167 | 97 | 0.948 (0.899, 0.989) | 0.944 (0.890, 0.988) | 0.983 (0.943, 1.000) |
| Punjab | 207 | 91 | 0.879 (0.808, 0.946) | 0.875 (0.801, 0.943) | 0.914 (0.810, 1.000) |

Per-class precision, recall and F1, confusion matrices, selected parameters, and all confidence intervals are in `metrics_loso.json`.
