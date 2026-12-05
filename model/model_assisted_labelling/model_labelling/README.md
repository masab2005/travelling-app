# Fresh Model Labelling Package

This package contains the updated source CSV, annotation guide, fresh model code, model artifact, predictions, validation results, review worksheets, and report.

## Start here
- `reports/model_assisted_labelling_report.docx` is the main report.
- `outputs/updated_dataset_fresh_model_status.csv` contains the fresh best-label prediction for every old pseudo-labelled row, plus the retained human labels. Check `completed_label_source` and `new_label_status`.
- `outputs/fresh_human_review_worksheet.csv` contains the 17 rows below the confidence rule.
- `audit/fresh_blind_audit_worksheet.csv` is an unfilled blind sample of model proposals. No new human audit labels were available for this run.

## Important
The current run trained only on the 1,997 human-sourced examples in the updated CSV. The 3,063 old model labels were not used as training targets. They are retained only in prior-label columns. The 3,046 higher-confidence outputs are still model proposals pending blind audit. The 17 lower-confidence rows have best model labels but are marked provisional. No model output is presented as a new human label.

Files named `*_key_do_not_show_to_reviewer.csv` contain predictions. Do not share these keys before a blind audit is complete.

## Re-run
Run `code/run_updated_pipeline.py` in the workspace environment shown in `model/environment.json`. The script expects the source at `/home/user/uploads/fyp_labelling_v1-2.csv`. Update paths if you move the project.
