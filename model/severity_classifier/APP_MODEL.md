# Live App Severity Model

The app model is a balanced logistic-regression classifier over frozen
BAAI/bge-base-en-v1.5 sentence embeddings. The encoder is not fine-tuned.

- Training data: all 5,060 rows in `model/fyp_labelling_v1.csv`, including
  pseudo-labelled rows, plus 318 hand-checked rows from
  `model/augmentation_set_2026-12-05.csv` (5,378 rows total).
- Retraining date: 2026-12-05.
- The 318 hand-checked augmentation rows were added to repair negation handling
  and short closure statements identified by stress testing.
- Logistic regression: `C = 10.0`, `class_weight = "balanced"`, `solver =
  "liblinear"`, `max_iter = 2000`, `random_state = 20261205`.
- Encoder revision: `a5beb1e3e68b9ab74eb54cfd186867f64f240e1a`.
- Embeddings: raw segment text, no instruction prefix, 768 dimensions,
  L2-normalized.
- Label 1: General Weather Concern.
- Label 2: Travel-Impact Warning.

Before encoding, the predictor screens for the explicit all-clear phrases
defined in `predict_severity.py`. A match returns Class 1 with
`rule_screened = true` and its `matched_pattern`; bare `no` or `not` is not
screened. Non-matching text is passed unchanged to BGE.

## Expected held-out performance

The verified document-disjoint experiment metrics are the expected performance
reference for the app model. They were measured on held-out human-labelled test
rows before fitting the final app classifier on the full corpus:

| Metric | Expected value |
|---|---:|
| Accuracy | 0.946 |
| Macro-F1 | 0.945 |
| Class 2 recall | 0.994 |

These are experiment results, not estimates from the full-corpus app fit.
