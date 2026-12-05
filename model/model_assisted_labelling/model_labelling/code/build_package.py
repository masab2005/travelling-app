from pathlib import Path
import shutil, zipfile, json
ROOT=Path('/home/user')
RUN=ROOT/'model_labelling_run'
PKG=ROOT/'model_labelling'
if PKG.exists(): shutil.rmtree(PKG)
for s in ['inputs','code','model','outputs','audit','reports']:(PKG/s).mkdir(parents=True,exist_ok=True)

def cp(src,rel):
 src=Path(src)
 if not src.exists(): raise FileNotFoundError(src)
 dst=PKG/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(src,dst)

# Current clean source and its annotation guide.
cp(ROOT/'uploads/fyp_labelling_v1-2.csv','inputs/fyp_labelling_v1-2.csv')
cp(ROOT/'uploads/annotator_guide.md','inputs/annotator_guide.md')
# New run code only. Previous-run scripts are not included or used.
for n in ['run_updated_pipeline.py','create_report_docx.py','build_package.py']:
 cp(RUN/n,'code/'+n)
# Fresh model and environment.
cp(RUN/'fresh_calibrated_model.joblib','model/fresh_calibrated_model.joblib')
cp(RUN/'environment.json','model/environment.json')
# Main outputs and reproducibility material.
for n in ['updated_dataset_fresh_model_status.csv','fresh_model_predictions_for_old_pseudo_rows.csv',
          'fresh_human_review_worksheet.csv','development_oof_predictions.csv',
          'locked_human_test_predictions.csv','human_split_manifest.csv','fresh_run_metrics.json']:
 cp(RUN/n,'outputs/'+n)
# Blind audit materials. Keys contain predictions, keep them away from reviewers.
for n in ['fresh_blind_audit_worksheet.csv','fresh_blind_audit_key_do_not_show_to_reviewer.csv']:
 cp(RUN/n,'audit/'+n)
cp(RUN/'model_assisted_labelling_report.md','reports/model_assisted_labelling_report.md')
cp(RUN/'model_assisted_labelling_report.docx','reports/model_assisted_labelling_report.docx')
cp(ROOT/'model_labelling_plan.md','reports/model_labelling_plan.md')
readme='''# Fresh Model Labelling Package\n\nThis package contains the updated source CSV, annotation guide, fresh model code, model artifact, predictions, validation results, review worksheets, and report.\n\n## Start here\n- `reports/model_assisted_labelling_report.docx` is the main report.\n- `outputs/updated_dataset_fresh_model_status.csv` contains the fresh best-label prediction for every old pseudo-labelled row, plus the retained human labels. Check `completed_label_source` and `new_label_status`.\n- `outputs/fresh_human_review_worksheet.csv` contains the 17 rows below the confidence rule.\n- `audit/fresh_blind_audit_worksheet.csv` is an unfilled blind sample of model proposals. No new human audit labels were available for this run.\n\n## Important\nThe current run trained only on the 1,997 human-sourced examples in the updated CSV. The 3,063 old model labels were not used as training targets. They are retained only in prior-label columns. The 3,046 higher-confidence outputs are still model proposals pending blind audit. The 17 lower-confidence rows have best model labels but are marked provisional. No model output is presented as a new human label.\n\nFiles named `*_key_do_not_show_to_reviewer.csv` contain predictions. Do not share these keys before a blind audit is complete.\n\n## Re-run\nRun `code/run_updated_pipeline.py` in the workspace environment shown in `model/environment.json`. The script expects the source at `/home/user/uploads/fyp_labelling_v1-2.csv`. Update paths if you move the project.\n'''
(PKG/'README.md').write_text(readme,encoding='utf-8')
manifest=[]
for p in sorted(PKG.rglob('*')):
 if p.is_file():manifest.append({'path':str(p.relative_to(PKG)),'size_bytes':p.stat().st_size})
(PKG/'package_manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
zip_path=ROOT/'model_labelling.zip'
if zip_path.exists():zip_path.unlink()
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(PKG.rglob('*')):
  if p.is_file():z.write(p,Path('model_labelling')/p.relative_to(PKG))
print('files',len(manifest),'zip bytes',zip_path.stat().st_size,'path',zip_path)
