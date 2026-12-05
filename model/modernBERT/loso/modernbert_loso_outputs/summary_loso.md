# ModernBERT-base (fine-tuned) - leave-one-source-out

| Held-out authority | Human test rows | Accuracy | Macro-F1 | Class 2 recall |
|---|---:|---:|---:|---:|
| NDMA | 919 | 0.892 | 0.891 | 0.936 |
| Sindh | 890 | 0.900 | 0.899 | 0.859 |
| KP | 97 | 0.969 | 0.967 | 0.983 |
| Punjab | 91 | 0.923 | 0.920 | 0.943 |

Headline metrics use seed-averaged probabilities, scored on human-labelled test rows only; per-seed means and spreads are in metrics_loso.json. LOSO is exploratory.