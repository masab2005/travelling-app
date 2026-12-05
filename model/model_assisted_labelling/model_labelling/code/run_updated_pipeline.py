"""Fresh model-assisted labelling run for fyp_labelling_v1-2.csv.

Old model_pseudo_label values are stored for traceability but never used as
training targets. Human-source final_label values are the only targets.
"""
from pathlib import Path
from collections import Counter
import json
import re
import numpy as np
import pandas as pd
import joblib
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, balanced_accuracy_score,
    brier_score_loss, confusion_matrix, f1_score, precision_score,
    recall_score, cohen_kappa_score)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import Pipeline

ROOT = Path('/home/user')
INPUT = ROOT / 'uploads/fyp_labelling_v1-2.csv'
OUT = ROOT / 'model_labelling_run'
OUT.mkdir(exist_ok=True)

HUMAN_SOURCES = {'human_final','human_review','human_blind_audit','human_additional_review'}
MODEL_SOURCE = 'model_pseudo_label'
HOLDOUT_SEED = 15
OUTER_SEED = 2026
CALIBRATION_SEED = 3301
TARGET_PRECISION = 0.95
MIN_OOF_SUPPORT = 40
MODEL_VERSION = 'fresh-tfidf-word-char-logreg-sigmoid-v2'


def pdf_sets(series):
    return series.fillna('').apply(lambda s: {v.strip() for v in str(s).split(';') if v.strip()})


def connected_components_by_pdf(frame):
    parent = list(range(len(frame)))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b):
        a, b = find(a), find(b)
        if a != b:
            parent[b] = a
    owner = {}
    for i, docs in enumerate(pdf_sets(frame.appears_in_pdfs)):
        for doc in docs:
            if doc in owner:
                union(i, owner[doc])
            else:
                owner[doc] = i
    return np.asarray([find(i) for i in range(len(frame))])


def make_base_model():
    features = FeatureUnion([
        ('word', TfidfVectorizer(ngram_range=(1,2), min_df=2,
                                 max_features=50000, sublinear_tf=True)),
        ('char', TfidfVectorizer(analyzer='char_wb', ngram_range=(3,5), min_df=2,
                                 max_features=60000, sublinear_tf=True)),
    ])
    return Pipeline([
        ('features', features),
        ('classifier', LogisticRegression(C=1.0, class_weight='balanced',
                                          max_iter=3000, random_state=2026)),
    ])


def wilson(k, n, z=1.959963984540054):
    if n == 0:
        return None
    p = k/n
    den = 1 + z*z/n
    center = (p + z*z/(2*n))/den
    half = z*np.sqrt(p*(1-p)/n + z*z/(4*n*n))/den
    return [float(center-half), float(center+half)]


def binary_metrics(y_true, p2, threshold=0.5):
    ypred = np.where(p2 >= threshold, 2, 1)
    cm = confusion_matrix(y_true, ypred, labels=[1,2])
    return {
        'confusion_matrix_true_rows_predicted_columns_order_1_2': cm.tolist(),
        'class2_precision': float(precision_score(y_true, ypred, pos_label=2, zero_division=0)),
        'class2_recall': float(recall_score(y_true, ypred, pos_label=2, zero_division=0)),
        'class2_f1': float(f1_score(y_true, ypred, pos_label=2, zero_division=0)),
        'macro_f1': float(f1_score(y_true, ypred, average='macro', zero_division=0)),
        'balanced_accuracy': float(balanced_accuracy_score(y_true, ypred)),
        'class2_pr_auc': float(average_precision_score((y_true == 2).astype(int), p2)),
        'brier_class2': float(brier_score_loss((y_true == 2).astype(int), p2)),
    }


def select_precision_threshold(prob, correct, target=TARGET_PRECISION, min_n=MIN_OOF_SUPPORT):
    """Choose the lowest threshold meeting precision target and minimum support."""
    prob = np.asarray(prob)
    candidates = np.unique(np.concatenate([np.linspace(0.50, 0.999, 500), prob[prob >= 0.50]]))
    best = None
    for t in candidates:
        mask = prob >= t
        n = int(mask.sum())
        if n < min_n:
            continue
        precision = float(np.mean(correct[mask]))
        if precision >= target:
            row = {'threshold': float(t), 'accepted_n': n, 'precision_oof': precision,
                   'recall_of_class_oof': float(mask[correct].sum()/max(1,int(correct.sum())))}
            if best is None or t < best['threshold']:
                best = row
    return best

# Read and validate the updated source.
df = pd.read_csv(INPUT)
df['row_id'] = np.arange(len(df))
if len(df) != 5060:
    print(f'NOTICE: updated file has {len(df)} rows, not the preliminary 5,060-row count')
if not df.label_source.isin(HUMAN_SOURCES | {MODEL_SOURCE}).all():
    raise ValueError('Unexpected label_source value. Inspect before continuing.')
if df.segment_text.isna().any() or df.segment_text.fillna('').str.strip().eq('').any():
    raise ValueError('Blank segment_text found. Review data before training.')
if df.final_label.isna().any() or not df.final_label.isin([1,2]).all():
    raise ValueError('Expected current final_label values 1/2 on every row.')
if df.canonical_segment_id.duplicated().any():
    raise ValueError('Duplicate canonical_segment_id found. Resolve before splitting.')

human = df[df.label_source.isin(HUMAN_SOURCES)].copy().reset_index(drop=True)
human['target'] = human.final_label.astype(int)
human['primary_pdf'] = human.canonical_segment_id.astype(str).str.rsplit('_', n=1).str[0]
old_model = df[df.label_source == MODEL_SOURCE].copy()
if len(human) < 500 or len(old_model) == 0:
    raise ValueError('Unexpected human/model source counts; stop and inspect.')

# Source-aware locked holdout: primary-source groups, then purge any development
# row that cites a PDF also appearing in the test set.
holdout = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=HOLDOUT_SEED)
train_idx, test_idx = next(holdout.split(human, human.target, human.primary_pdf))
provisional_dev = human.iloc[train_idx].copy()
test = human.iloc[test_idx].copy()
test_docs = set().union(*pdf_sets(test.appears_in_pdfs).tolist())
provisional_sets = pdf_sets(provisional_dev.appears_in_pdfs)
purge_mask = provisional_sets.apply(lambda docs: bool(docs & test_docs))
purged = provisional_dev[purge_mask].copy()
dev = provisional_dev[~purge_mask].copy().reset_index(drop=True)
test = test.reset_index(drop=True)

# Nested group-aware cross-fitting. Every outer validation row is scored by a
# calibrated model whose base estimator did not train on that row.
outer_groups = connected_components_by_pdf(dev)
outer = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=OUTER_SEED)
oof_p2 = np.full(len(dev), np.nan)
oof_fold = np.full(len(dev), -1)
for fold, (tr, va) in enumerate(outer.split(dev.segment_text, dev.target, outer_groups)):
    xtr = dev.iloc[tr].segment_text.astype(str)
    ytr = dev.iloc[tr].target.to_numpy()
    xva = dev.iloc[va].segment_text.astype(str)
    groups_tr = outer_groups[tr]
    inner = StratifiedGroupKFold(n_splits=4, shuffle=True, random_state=700+fold)
    inner_splits = list(inner.split(np.zeros(len(tr)), ytr, groups_tr))
    calibrated = CalibratedClassifierCV(estimator=make_base_model(), method='sigmoid',
                                        cv=inner_splits, ensemble=True)
    calibrated.fit(xtr, ytr)
    p2 = calibrated.predict_proba(xva)[:, list(calibrated.classes_).index(2)]
    oof_p2[va] = p2
    oof_fold[va] = fold
if np.isnan(oof_p2).any():
    raise RuntimeError('Missing out-of-fold scores')

y_dev = dev.target.to_numpy()
# Precision-threshold study, separately for predicted Class 2 and predicted Class 1.
class2_threshold = select_precision_threshold(oof_p2, y_dev == 2)
class1_threshold = select_precision_threshold(1-oof_p2, y_dev == 1)
thresholds = {
    'class2': class2_threshold,
    'class1': class1_threshold,
    'minimum_oof_precision_target': TARGET_PRECISION,
    'minimum_oof_support': MIN_OOF_SUPPORT,
    'selected_using': 'development-only nested group-aware out-of-fold predictions',
}

# Fit final calibrated model on development data only.
final_groups = connected_components_by_pdf(dev)
final_cv = list(StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=CALIBRATION_SEED)
                .split(np.zeros(len(dev)), dev.target.to_numpy(), final_groups))
final_model = CalibratedClassifierCV(estimator=make_base_model(), method='sigmoid',
                                     cv=final_cv, ensemble=True)
final_model.fit(dev.segment_text.astype(str), dev.target.to_numpy())
class2_index = list(final_model.classes_).index(2)

# One-shot locked human test evaluation, after thresholds are frozen.
test_p2 = final_model.predict_proba(test.segment_text.astype(str))[:, class2_index]
test_y = test.target.to_numpy()
test_metrics = binary_metrics(test_y, test_p2, 0.5)
test_p1 = 1-test_p2
m2 = (class2_threshold is not None) & (test_p2 >= (class2_threshold['threshold'] if class2_threshold else 2.0))
m1 = (class1_threshold is not None) & (test_p1 >= (class1_threshold['threshold'] if class1_threshold else 2.0))
# Boolean scalar & vector is safe and yields no accepted rows if a threshold is absent.
accepted = np.asarray(m1) | np.asarray(m2)
accepted_pred = np.where(np.asarray(m2), 2, 1)
test_metrics['frozen_threshold_auto_accept'] = {
    'class1_threshold': class1_threshold,
    'class2_threshold': class2_threshold,
    'accepted_n': int(accepted.sum()),
    'coverage': float(accepted.mean()),
    'accepted_accuracy': float(np.mean(accepted_pred[accepted] == test_y[accepted])) if accepted.any() else None,
    'class1_accepted_n': int(np.asarray(m1).sum()),
    'class1_precision': float(np.mean(test_y[np.asarray(m1)] == 1)) if np.asarray(m1).any() else None,
    'class2_accepted_n': int(np.asarray(m2).sum()),
    'class2_precision': float(np.mean(test_y[np.asarray(m2)] == 2)) if np.asarray(m2).any() else None,
}
cm = np.asarray(test_metrics['confusion_matrix_true_rows_predicted_columns_order_1_2'])
tp2, fp2, fn2 = int(cm[1,1]), int(cm[0,1]), int(cm[1,0])
test_metrics['wilson_95_intervals'] = {
    'class2_precision': wilson(tp2, tp2+fp2),
    'class2_recall': wilson(tp2, tp2+fn2),
}

# Generate fresh scores and labels for the rows whose old source was model_pseudo_label.
p_target = final_model.predict_proba(old_model.segment_text.astype(str))
target_p2 = p_target[:, class2_index]
target_p1 = 1-target_p2
predicted = np.where(target_p2 >= 0.5, 2, 1)
confidence = np.maximum(target_p1, target_p2)
threshold_pass = np.zeros(len(old_model), dtype=bool)
for i, cls in enumerate(predicted):
    threshold = class2_threshold if cls == 2 else class1_threshold
    if threshold is not None:
        threshold_pass[i] = confidence[i] >= threshold['threshold']

predictions = old_model[['row_id','segment_text','canonical_segment_id','appears_in_pdfs',
                         'final_label','label_source']].copy()
predictions = predictions.rename(columns={'final_label':'prior_final_label','label_source':'prior_label_source'})
predictions['new_model_prediction'] = predicted
predictions['p_class_1'] = target_p1
predictions['p_class_2'] = target_p2
predictions['confidence'] = confidence
predictions['threshold_pass'] = threshold_pass
predictions['new_model_label'] = predicted
predictions['new_label_status'] = np.where(threshold_pass,
    'model_proposal_pending_blind_audit', 'model_low_confidence_human_review_recommended')
predictions['model_version'] = MODEL_VERSION
predictions['class1_threshold'] = class1_threshold['threshold'] if class1_threshold else np.nan
predictions['class2_threshold'] = class2_threshold['threshold'] if class2_threshold else np.nan

# Combine human labels with fresh model proposals. Old model labels remain only
# in prior_final_label and do not enter training or the new completed_label.
all_rows = df.copy().rename(columns={'final_label':'prior_final_label','label_source':'prior_label_source'})
all_rows['completed_label'] = np.nan
all_rows['completed_label_source'] = ''
all_rows.loc[all_rows.prior_label_source.isin(HUMAN_SOURCES), 'completed_label'] = all_rows.loc[
    all_rows.prior_label_source.isin(HUMAN_SOURCES), 'prior_final_label']
all_rows.loc[all_rows.prior_label_source.isin(HUMAN_SOURCES), 'completed_label_source'] = all_rows.loc[
    all_rows.prior_label_source.isin(HUMAN_SOURCES), 'prior_label_source']
all_rows['new_model_prediction'] = np.nan
all_rows['p_class_1'] = np.nan
all_rows['p_class_2'] = np.nan
all_rows['confidence'] = np.nan
all_rows['new_label_status'] = np.where(all_rows.prior_label_source.isin(HUMAN_SOURCES),
                                         'human_label_retained', 'awaiting_fresh_model')
all_rows['model_version'] = ''
idx = predictions.row_id
all_rows.loc[all_rows.row_id.isin(idx), 'new_model_prediction'] = all_rows.loc[all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').new_model_prediction)
all_rows.loc[all_rows.row_id.isin(idx), 'p_class_1'] = all_rows.loc[all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').p_class_1)
all_rows.loc[all_rows.row_id.isin(idx), 'p_class_2'] = all_rows.loc[all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').p_class_2)
all_rows.loc[all_rows.row_id.isin(idx), 'confidence'] = all_rows.loc[all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').confidence)
all_rows.loc[all_rows.row_id.isin(idx), 'completed_label'] = all_rows.loc[all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').new_model_label)
all_rows.loc[all_rows.row_id.isin(idx), 'completed_label_source'] = np.where(
    predictions.set_index('row_id').loc[all_rows.loc[all_rows.row_id.isin(idx),'row_id'], 'threshold_pass'].to_numpy(),
    'new_model_pseudo_label_pending_audit','new_model_low_confidence_provisional')
all_rows.loc[all_rows.row_id.isin(idx), 'new_label_status'] = all_rows.loc[
    all_rows.row_id.isin(idx), 'row_id'].map(predictions.set_index('row_id').new_label_status)
all_rows.loc[all_rows.row_id.isin(idx), 'model_version'] = MODEL_VERSION

# Create a human review queue for low-confidence rows and a separate blinded audit sample.
review = predictions[~predictions.threshold_pass].copy()
review_sheet = review[['row_id','segment_text']].copy()
review_sheet['human_label'] = ''
review_sheet['reviewer_id'] = ''
review_sheet['label_notes'] = ''
review_sheet.to_csv(OUT/'fresh_human_review_worksheet.csv', index=False)

accepted_pool = predictions[predictions.threshold_pass].copy()
rng = np.random.default_rng(20261204)
def stratified_audit_sample(pool, target_total=200, class2_target=150):
    pieces=[]
    c2=pool[pool.new_model_prediction==2]
    c1=pool[pool.new_model_prediction==1]
    n2=min(class2_target,len(c2))
    n1=min(target_total-n2,len(c1))
    if n2< class2_target:
        n1=min(target_total-n2,len(c1))
    if n1<target_total-n2 and n2<target_total:
        n2=min(target_total-n1,len(c2))
    for cls, sub, n in [(2,c2,n2),(1,c1,n1)]:
        if n:
            take=sub.sample(n=n,random_state=int(rng.integers(0,2**31-1))).copy()
            take['audit_pool_n']=len(sub)
            take['audit_sample_n']=n
            take['audit_inclusion_probability']=n/len(sub)
            pieces.append(take)
    if not pieces:
        return pd.DataFrame()
    return pd.concat(pieces,ignore_index=True).sample(frac=1,random_state=773).reset_index(drop=True)

audit_sample = stratified_audit_sample(accepted_pool)
if len(audit_sample):
    audit_sample['audit_row_id']=[f'B{i:03d}' for i in range(1,len(audit_sample)+1)]
    audit_sample['sampling_weight']=1/audit_sample.audit_inclusion_probability
    audit_sample[['audit_row_id','row_id','new_model_prediction','p_class_1','p_class_2',
                  'confidence','audit_pool_n','audit_sample_n','audit_inclusion_probability',
                  'sampling_weight']].to_csv(OUT/'fresh_blind_audit_key_do_not_show_to_reviewer.csv',index=False)
    blind=audit_sample[['audit_row_id','segment_text']].copy()
    blind['human_audit_label']=''
    blind['reviewer_id']=''
    blind['audit_notes']=''
    blind.to_csv(OUT/'fresh_blind_audit_worksheet.csv',index=False)
else:
    pd.DataFrame(columns=['audit_row_id','segment_text','human_audit_label','reviewer_id','audit_notes']).to_csv(OUT/'fresh_blind_audit_worksheet.csv',index=False)

# Persist model and all diagnostics.
final_model.classes_  # keep references explicit for saved estimator
joblib.dump(final_model, OUT/'fresh_calibrated_model.joblib')
pd.DataFrame({'row_id':dev.row_id,'canonical_segment_id':dev.canonical_segment_id,
              'human_final_label':y_dev,'p_class_1_oof':1-oof_p2,'p_class_2_oof':oof_p2,
              'outer_fold':oof_fold}).to_csv(OUT/'development_oof_predictions.csv',index=False)
predictions.to_csv(OUT/'fresh_model_predictions_for_old_pseudo_rows.csv',index=False)
all_rows.to_csv(OUT/'updated_dataset_fresh_model_status.csv',index=False)
test_rows=pd.DataFrame({'row_id':test.row_id,'canonical_segment_id':test.canonical_segment_id,
    'human_final_label':test.target,'p_class_1':1-test_p2,'p_class_2':test_p2,
    'predicted_class_at_0_5':np.where(test_p2>=0.5,2,1)})
test_rows.to_csv(OUT/'locked_human_test_predictions.csv',index=False)
# Split manifest identifies every human row and why it was used or withheld.
manifest=[]
for _,r in dev.iterrows(): manifest.append({'row_id':int(r.row_id),'role':'development'})
for _,r in test.iterrows(): manifest.append({'row_id':int(r.row_id),'role':'locked_human_test'})
for _,r in purged.iterrows(): manifest.append({'row_id':int(r.row_id),'role':'purged_source_overlap'})
pd.DataFrame(manifest).to_csv(OUT/'human_split_manifest.csv',index=False)

human_label_counts={str(k):int(v) for k,v in human.target.value_counts().sort_index().items()}
old_model_class_counts={str(k):int(v) for k,v in old_model.final_label.value_counts().sort_index().items()}
threshold_pass_counts={str(k):int(v) for k,v in predictions[predictions.threshold_pass].new_model_prediction.value_counts().sort_index().items()}
low_counts={str(k):int(v) for k,v in review.new_model_prediction.value_counts().sort_index().items()}
results={
    'input_file':INPUT.name,'rows':int(len(df)),'human_sourced_rows':int(len(human)),
    'human_source_class_counts':human_label_counts,'old_model_rows_cleared_for_fresh_prediction':int(len(old_model)),
    'old_model_label_class_counts_not_used_as_targets':old_model_class_counts,
    'development_rows_after_purge':int(len(dev)),
    'development_class_counts':{str(k):int(v) for k,v in dev.target.value_counts().sort_index().items()},
    'locked_test_rows':int(len(test)),
    'locked_test_class_counts':{str(k):int(v) for k,v in test.target.value_counts().sort_index().items()},
    'source_overlap_rows_purged_from_development':int(len(purged)),
    'development_oof_at_0_5':binary_metrics(y_dev,oof_p2,0.5),
    'thresholds_selected':thresholds,
    'locked_human_test_at_0_5':test_metrics,
    'new_predictions_for_prior_model_rows':int(len(predictions)),
    'new_model_confident_proposals':int(predictions.threshold_pass.sum()),
    'confident_proposals_by_class':threshold_pass_counts,
    'low_confidence_rows_recommended_for_human_review':int(len(review)),
    'low_confidence_by_predicted_class':low_counts,
    'blind_audit_sample_rows_prepared_not_human_labelled':int(len(audit_sample)),
    'blind_audit_sample_class_counts':{str(k):int(v) for k,v in audit_sample.new_model_prediction.value_counts().sort_index().items()} if len(audit_sample) else {},
    'model_version':MODEL_VERSION,
    'human_labels_reused_from_updated_csv_only':True,
    'old_model_labels_used_for_training':False,
}
(OUT/'fresh_run_metrics.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
(OUT/'environment.json').write_text(json.dumps({'python_version':__import__('platform').python_version(),
    'pandas':pd.__version__,'numpy':np.__version__,'scikit_learn':sklearn.__version__,
    'model_version':MODEL_VERSION,'seeds':{'holdout':HOLDOUT_SEED,'outer_cv':OUTER_SEED,
    'final_calibration':CALIBRATION_SEED,'audit':20261204}},indent=2),encoding='utf-8')
print(json.dumps(results,indent=2))
