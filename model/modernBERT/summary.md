# ModernBERT-base (fine-tuned)

| Split | Accuracy (mean +/- std) | Macro-F1 (mean +/- std) | Class 2 recall (mean +/- std) |
|---|---:|---:|---:|
| random | 0.960 +/- 0.005 | 0.960 +/- 0.005 | 0.982 +/- 0.005 |
| document | 0.912 +/- 0.006 | 0.911 +/- 0.006 | 0.962 +/- 0.005 |
| chronological | 0.966 +/- 0.002 | 0.966 +/- 0.002 | 0.966 +/- 0.002 |

Headline metrics use seed-averaged probabilities, scored on human-labelled test rows only; see metrics.json for confusion matrices, per-class scores and bootstrap CIs.

| Split | Accuracy delta vs baseline | Macro-F1 delta vs baseline | Class 2 recall delta vs baseline |
|---|---:|---:|---:|
| random | +0.030 | +0.030 | +0.005 |
| document | -0.010 | -0.010 | +0.017 |
| chronological | +0.043 | +0.044 | +0.055 |