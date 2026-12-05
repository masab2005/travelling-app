# Nine-City Application Evaluation

- Frozen document-disjoint test documents: 164.
- Document-city pairs: 1476.
- Pairs excluded for pseudo-label-only Class 2 evidence: 0.
- Predictions are the saved BGE document-split predictions; no model was retrained or re-predicted.
- Location linking reuses the direct and region-implied gazetteer patterns from `extract_segments.py`.
- Overall metrics are micro-aggregated over scorable document-city pairs.

| City | Scored pairs | Excluded pairs | Correct warnings | Missed warnings | False alarms | Correct quiets | Warning recall | False alarm rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Hunza | 164 | 0 | 25 | 0 | 3 | 136 | 1.000 | 0.022 |
| Skardu | 164 | 0 | 25 | 0 | 3 | 136 | 1.000 | 0.022 |
| Gilgit | 164 | 0 | 25 | 0 | 2 | 137 | 1.000 | 0.014 |
| Naran | 164 | 0 | 32 | 0 | 3 | 129 | 1.000 | 0.023 |
| Swat | 164 | 0 | 33 | 0 | 2 | 129 | 1.000 | 0.015 |
| Murree/Galliyat | 164 | 0 | 25 | 0 | 1 | 138 | 1.000 | 0.007 |
| Chitral | 164 | 0 | 32 | 0 | 2 | 130 | 1.000 | 0.015 |
| Dir | 164 | 0 | 34 | 0 | 3 | 127 | 1.000 | 0.023 |
| Neelum Valley | 164 | 0 | 24 | 0 | 3 | 137 | 1.000 | 0.021 |
| Overall | 1476 | 0 | 255 | 0 | 22 | 1199 | 1.000 | 0.018 |

- Documents eligible for the strict all-nine calculation (all nine pairs scorable): 164.
- Documents with all nine pairs scorable and correct: 160.
- Truth is WARNING when at least one linked human-labelled segment has Class 2; otherwise it is QUIET. A pair with pseudo-labelled Class 2 evidence but no human Class 2 evidence is excluded.
- The system answers WARNING when any linked segment has a saved Class 2 prediction.
