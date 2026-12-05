import csv
import hashlib
import json
from pathlib import Path
from typing import Any

import numpy as np

from tfidf_logreg.train_tfidf_logreg import (
    BOOTSTRAP_REPLICATES,
    BOOTSTRAP_SEED_BASE,
    LABELS,
    PSEUDO_LABEL_SOURCE,
    bootstrap_intervals,
    choose_validation_groups,
    load_records,
    metric_values,
    read_csv,
    unique_index,
    validate_frozen_splits,
)


MODEL_ROOT = Path(__file__).resolve().parent
SPLITS_PATH = MODEL_ROOT / "fyp_splits_frozen.csv"
AUTHORITIES = ("NDMA", "Sindh", "KP", "Punjab")
EXPECTED_FOLD_COUNTS = {
    "NDMA": (2139, 919),
    "Sindh": (2547, 890),
    "KP": (167, 97),
    "Punjab": (207, 91),
}
BOOTSTRAP_SEEDS = {
    authority: BOOTSTRAP_SEED_BASE + index
    for index, authority in enumerate(AUTHORITIES)
}
PREDICTION_COLUMNS = (
    "split",
    "canonical_segment_id",
    "primary_document",
    "authority",
    "issue_date",
    "true_label",
    "predicted_label",
    "probability",
    "probability_class_1",
    "probability_class_2",
    "label_source",
    "human_ground_truth",
    "held_out_authority",
)


def load_loso_data() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    records = load_records()
    baseline_validation = validate_frozen_splits(records)
    split_rows = read_csv(SPLITS_PATH)
    split_by_id = unique_index(
        split_rows, "canonical_segment_id", SPLITS_PATH.name
    )
    if set(split_by_id) != {row["canonical_segment_id"] for row in records}:
        raise ValueError("LOSO manifest IDs do not match the loaded corpus.")

    for row in records:
        authority = split_by_id[row["canonical_segment_id"]]["loso_held_out"].strip()
        if authority not in AUTHORITIES:
            raise ValueError(
                f"Unexpected loso_held_out value {authority!r} for "
                f"{row['canonical_segment_id']}."
            )
        row["loso_held_out"] = authority

    actual_counts: dict[str, dict[str, int]] = {}
    for authority in AUTHORITIES:
        test_rows = [
            row for row in records if row["loso_held_out"] == authority
        ]
        human_rows = [
            row
            for row in test_rows
            if row["label_source"] != PSEUDO_LABEL_SOURCE
        ]
        actual = {"test_rows": len(test_rows), "human_test_rows": len(human_rows)}
        actual_counts[authority] = actual
        expected = EXPECTED_FOLD_COUNTS[authority]
        if (actual["test_rows"], actual["human_test_rows"]) != expected:
            raise ValueError(
                f"LOSO count mismatch for {authority}: expected {expected}, "
                f"found {(actual['test_rows'], actual['human_test_rows'])}."
            )

    return records, {
        "row_count": len(records),
        "unique_segment_count": len(
            {row["canonical_segment_id"] for row in records}
        ),
        "unique_primary_document_count": len(
            {row["primary_document"] for row in records}
        ),
        "expected_fold_counts": {
            authority: {
                "test_rows": EXPECTED_FOLD_COUNTS[authority][0],
                "human_test_rows": EXPECTED_FOLD_COUNTS[authority][1],
            }
            for authority in AUTHORITIES
        },
        "actual_fold_counts": actual_counts,
        "main_split_validation": {
            key: value
            for key, value in baseline_validation.items()
            if key != "records"
        },
        "frozen_split_file": SPLITS_PATH.name,
    }


def fold_rows(
    records: list[dict[str, Any]], held_out_authority: str
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    test_rows = [
        row
        for row in records
        if row["loso_held_out"] == held_out_authority
    ]
    training_rows = [
        row
        for row in records
        if row["loso_held_out"] != held_out_authority
    ]
    if not training_rows or not test_rows:
        raise ValueError(f"Empty training or test data for {held_out_authority}.")
    return training_rows, test_rows


def prepare_validation(
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    fold_label: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    validation_documents, validation_seed = choose_validation_groups(
        training_rows, test_rows, fold_label
    )
    validation_rows = [
        row
        for row in training_rows
        if row["primary_document"] in validation_documents
    ]
    tuning_training_rows = [
        row
        for row in training_rows
        if row["primary_document"] not in validation_documents
    ]
    validation_metric_rows = [
        row
        for row in validation_rows
        if row["label_source"] != PSEUDO_LABEL_SOURCE
    ]
    validation_info = {
        "document_group_column": "primary_document",
        "validation_seed": validation_seed,
        "validation_group_count": len(validation_documents),
        "validation_row_count": len(validation_rows),
        "validation_human_metric_row_count": len(validation_metric_rows),
        "validation_objective": "class_2_recall_then_macro_f1",
    }
    return (
        tuning_training_rows,
        validation_rows,
        validation_metric_rows,
        validation_info,
    )


def row_indices(
    rows: list[dict[str, Any]], index_by_id: dict[str, int]
) -> np.ndarray:
    return np.asarray(
        [index_by_id[row["canonical_segment_id"]] for row in rows],
        dtype=int,
    )


def make_prediction_rows(
    held_out_authority: str,
    test_rows: list[dict[str, Any]],
    predictions: np.ndarray,
    probabilities: np.ndarray,
    classes: list[int],
) -> list[dict[str, Any]]:
    class_1_index = classes.index(1)
    class_2_index = classes.index(2)
    result: list[dict[str, Any]] = []
    for index, row in enumerate(test_rows):
        predicted_label = int(predictions[index])
        probability_class_1 = float(probabilities[index, class_1_index])
        probability_class_2 = float(probabilities[index, class_2_index])
        result.append(
            {
                "split": "loso",
                "canonical_segment_id": row["canonical_segment_id"],
                "primary_document": row["primary_document"],
                "authority": row["authority"],
                "issue_date": row["issue_date"],
                "true_label": row["true_label"],
                "predicted_label": predicted_label,
                "probability": (
                    probability_class_1
                    if predicted_label == 1
                    else probability_class_2
                ),
                "probability_class_1": probability_class_1,
                "probability_class_2": probability_class_2,
                "label_source": row["label_source"],
                "human_ground_truth": row["human_ground_truth"],
                "held_out_authority": held_out_authority,
            }
        )
    return result


def save_fold_predictions(
    output_dir: Path,
    held_out_authority: str,
    prediction_rows: list[dict[str, Any]],
) -> str:
    path = output_dir / f"predictions_loso_{held_out_authority.lower()}.csv"
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=PREDICTION_COLUMNS)
        writer.writeheader()
        for row in prediction_rows:
            writer.writerow(
                {
                    **row,
                    "probability": f"{row['probability']:.12g}",
                    "probability_class_1": f"{row['probability_class_1']:.12g}",
                    "probability_class_2": f"{row['probability_class_2']:.12g}",
                }
            )
    return path.name


def fold_metrics(
    held_out_authority: str,
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    prediction_rows: list[dict[str, Any]],
) -> tuple[dict[str, Any], dict[str, Any]]:
    from sklearn.metrics import confusion_matrix

    metric_rows = [
        row
        for row in prediction_rows
        if row["label_source"] != PSEUDO_LABEL_SOURCE
    ]
    if not metric_rows:
        raise ValueError(
            f"No human-labelled test rows for {held_out_authority}."
        )
    y_true = np.asarray([row["true_label"] for row in metric_rows], dtype=int)
    y_predicted = np.asarray(
        [row["predicted_label"] for row in metric_rows], dtype=int
    )
    values = metric_values(y_true, y_predicted)
    matrix = confusion_matrix(y_true, y_predicted, labels=list(LABELS))
    seed = BOOTSTRAP_SEEDS[held_out_authority]
    intervals = bootstrap_intervals(metric_rows, seed)

    metrics: dict[str, Any] = {
        name: {
            "estimate": value,
            "ci_95_document_bootstrap": intervals[name],
        }
        for name, value in values.items()
    }
    metrics["confusion_matrix"] = {
        "labels_in_order": list(LABELS),
        "rows_true_columns_predicted": matrix.tolist(),
    }
    result = {
        "held_out_authority": held_out_authority,
        "training_row_count": len(training_rows),
        "training_pseudo_label_row_count": sum(
            row["label_source"] == PSEUDO_LABEL_SOURCE for row in training_rows
        ),
        "test_row_count": len(test_rows),
        "human_test_metric_row_count": len(metric_rows),
        "human_test_document_count": len(
            {row["primary_document"] for row in metric_rows}
        ),
        "bootstrap": {
            "method": "document-grouped percentile bootstrap",
            "group_column": "primary_document",
            "replicates": BOOTSTRAP_REPLICATES,
            "seed": seed,
            "confidence_level": 0.95,
        },
        "metrics_on_human_test_rows_only": metrics,
    }
    summary = {
        "held_out_authority": held_out_authority,
        "test_rows": len(test_rows),
        "human_test_rows": len(metric_rows),
        **{
            name: {
                "estimate": metrics[name]["estimate"],
                "ci_95": metrics[name]["ci_95_document_bootstrap"],
            }
            for name in ("accuracy", "macro_f1", "class_2_recall")
        },
    }
    return result, summary


def write_loso_summary(
    path: Path,
    model_name: str,
    tuning_description: str,
    fold_results: dict[str, dict[str, Any]],
) -> None:
    lines = [
        f"# {model_name} LOSO Results",
        "",
        "LOSO is exploratory. Results are reported separately for each held-out authority; no pooled or aggregate score is calculated.",
        "",
        f"- {tuning_description}",
        "- Metrics use only test rows whose `label_source` is not `model_pseudo_label`; predictions are saved for every test row.",
        "- Confidence intervals are 95% document-grouped percentile bootstrap intervals with 2,000 resamples.",
        "",
        "| Held-out authority | Test rows | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for authority in AUTHORITIES:
        result = fold_results[authority]
        metrics = result["metrics_on_human_test_rows_only"]
        row = result["summary"]
        lines.append(
            "| {authority} | {test_rows} | {human_rows} "
            "| {accuracy:.3f} ({accuracy_low:.3f}, {accuracy_high:.3f}) "
            "| {macro:.3f} ({macro_low:.3f}, {macro_high:.3f}) "
            "| {class2:.3f} ({class2_low:.3f}, {class2_high:.3f}) |".format(
                authority=authority,
                test_rows=row["test_rows"],
                human_rows=row["human_test_rows"],
                accuracy=metrics["accuracy"]["estimate"],
                accuracy_low=metrics["accuracy"]["ci_95_document_bootstrap"][0],
                accuracy_high=metrics["accuracy"]["ci_95_document_bootstrap"][1],
                macro=metrics["macro_f1"]["estimate"],
                macro_low=metrics["macro_f1"]["ci_95_document_bootstrap"][0],
                macro_high=metrics["macro_f1"]["ci_95_document_bootstrap"][1],
                class2=metrics["class_2_recall"]["estimate"],
                class2_low=metrics["class_2_recall"][
                    "ci_95_document_bootstrap"
                ][0],
                class2_high=metrics["class_2_recall"][
                    "ci_95_document_bootstrap"
                ][1],
            )
        )
    lines.extend(
        [
            "",
            "Per-class precision, recall and F1, confusion matrices, selected parameters, and all confidence intervals are in `metrics_loso.json`.",
        ]
    )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def embedding_cache_digest(records: list[dict[str, Any]]) -> str:
    digest = hashlib.sha256()
    for row in records:
        digest.update(row["canonical_segment_id"].encode("utf-8"))
        digest.update(b"\0")
        digest.update(row["segment_text"].encode("utf-8"))
        digest.update(b"\n")
    return digest.hexdigest()


def load_cached_bge_embeddings(
    records: list[dict[str, Any]],
) -> tuple[np.ndarray, dict[str, Any]]:
    cache_dir = MODEL_ROOT / "bge_logreg"
    cache_path = cache_dir / "bge_base_en_v1_5_embeddings.npz"
    manifest_path = cache_dir / "embedding_cache_manifest.json"
    if not cache_path.is_file() or not manifest_path.is_file():
        raise FileNotFoundError(
            "The main BGE embedding cache and manifest are required: "
            f"{cache_path}, {manifest_path}"
        )
    with manifest_path.open(encoding="utf-8") as file:
        manifest = json.load(file)
    expected_digest = embedding_cache_digest(records)
    if (
        manifest.get("model_id") != "BAAI/bge-base-en-v1.5"
        or manifest.get("raw_text_as_is") is not True
        or manifest.get("instruction_prefix") is not None
        or manifest.get("l2_normalized") is not True
        or manifest.get("embedding_dimension") != 768
        or manifest.get("text_and_id_sha256") != expected_digest
    ):
        raise ValueError("The cached BGE embedding manifest does not match this run.")

    with np.load(cache_path, allow_pickle=False) as cache:
        ids = cache["canonical_segment_ids"].astype(str)
        embeddings = np.asarray(cache["embeddings"], dtype=np.float32)
    expected_ids = np.asarray(
        [row["canonical_segment_id"] for row in records], dtype=str
    )
    if (
        not np.array_equal(ids, expected_ids)
        or embeddings.shape != (len(records), 768)
        or not np.isfinite(embeddings).all()
        or not np.allclose(np.linalg.norm(embeddings, axis=1), 1.0, atol=1e-4)
    ):
        raise ValueError("The cached BGE embedding matrix failed validation.")
    return embeddings, manifest
