# BGE + Logistic Regression LOSO Results

LOSO is exploratory. Results are reported separately for each held-out authority; no pooled or aggregate score is calculated.

- Cached frozen BGE embeddings were reused; only logistic-regression C was tuned per fold.
- Metrics use only test rows whose `label_source` is not `model_pseudo_label`; predictions are saved for every test row.
- Confidence intervals are 95% document-grouped percentile bootstrap intervals with 2,000 resamples.

| Held-out authority | Test rows | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) |
|---|---:|---:|---:|---:|---:|
| NDMA | 2139 | 919 | 0.888 (0.863, 0.914) | 0.886 (0.862, 0.912) | 0.928 (0.900, 0.953) |
| Sindh | 2547 | 890 | 0.927 (0.908, 0.945) | 0.927 (0.908, 0.945) | 0.926 (0.901, 0.949) |
| KP | 167 | 97 | 0.938 (0.886, 0.981) | 0.932 (0.874, 0.979) | 1.000 (1.000, 1.000) |
| Punjab | 207 | 91 | 0.890 (0.816, 0.964) | 0.885 (0.813, 0.961) | 0.886 (0.760, 0.977) |

Per-class precision, recall and F1, confusion matrices, selected parameters, and all confidence intervals are in `metrics_loso.json`.
