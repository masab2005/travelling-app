import csv
import json
import random
import warnings
from collections import defaultdict
from pathlib import Path
from typing import Any

import numpy as np
import sklearn
from sklearn.exceptions import ConvergenceWarning
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_recall_fscore_support,
    recall_score,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import FeatureUnion


MODEL_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = MODEL_DIR.parent
CORPUS_PATH = PROJECT_ROOT / "fyp_labelling_v1.csv"
METADATA_PATH = PROJECT_ROOT / "fyp_document_metadata.csv"
SPLITS_PATH = PROJECT_ROOT / "fyp_splits_frozen.csv"
OUTPUT_DIR = MODEL_DIR

LABELS = (1, 2)
CLASS_2 = 2
RANDOM_SEED = 20261204
VALIDATION_SEED_BASE = 20261204
VALIDATION_SEED_ATTEMPTS = 100
MODEL_SEED = 20261205
BOOTSTRAP_SEED_BASE = 20261206
BOOTSTRAP_REPLICATES = 2000
VALIDATION_GROUP_FRACTION = 0.2
PSEUDO_LABEL_SOURCE = "model_pseudo_label"

WORD_NGRAM_RANGES = ((1, 1), (1, 2))
CHAR_NGRAM_RANGES = ((2, 5), (3, 5))
C_VALUES = (0.1, 1.0, 10.0)
SPLITS = (
    ("random_split", "random"),
    ("document_split", "document"),
    ("chronological_split", "chronological"),
)


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def require_columns(
    rows: list[dict[str, str]], required: set[str], path: Path
) -> None:
    if not rows:
        raise ValueError(f"{path.name} contains no data rows.")
    missing = required - set(rows[0])
    if missing:
        raise ValueError(f"{path.name} is missing columns: {sorted(missing)}")


def unique_index(
    rows: list[dict[str, str]], key: str, source_name: str
) -> dict[str, dict[str, str]]:
    result: dict[str, dict[str, str]] = {}
    for row in rows:
        value = row[key].strip()
        if not value:
            raise ValueError(f"{source_name} contains an empty {key}.")
        if value in result:
            raise ValueError(f"{source_name} contains duplicate {key}: {value}")
        result[value] = row
    return result


def load_records() -> list[dict[str, Any]]:
    corpus = read_csv(CORPUS_PATH)
    metadata = read_csv(METADATA_PATH)
    split_rows = read_csv(SPLITS_PATH)

    require_columns(
        corpus,
        {"canonical_segment_id", "segment_text", "final_label", "label_source"},
        CORPUS_PATH,
    )
    require_columns(
        metadata,
        {"file_name", "authority", "issue_date"},
        METADATA_PATH,
    )
    require_columns(
        split_rows,
        {
            "canonical_segment_id",
            "primary_document",
            "authority",
            "issue_date",
            "label",
            "label_source",
            "human_ground_truth",
            "group_id",
            *(split_column for split_column, _ in SPLITS),
        },
        SPLITS_PATH,
    )

    corpus_by_id = unique_index(corpus, "canonical_segment_id", CORPUS_PATH.name)
    splits_by_id = unique_index(
        split_rows, "canonical_segment_id", SPLITS_PATH.name
    )
    metadata_by_file = unique_index(metadata, "file_name", METADATA_PATH.name)

    if corpus_by_id.keys() != splits_by_id.keys():
        missing_in_splits = sorted(corpus_by_id.keys() - splits_by_id.keys())
        missing_in_corpus = sorted(splits_by_id.keys() - corpus_by_id.keys())
        raise ValueError(
            "Corpus and frozen split IDs differ. "
            f"Missing from splits: {missing_in_splits[:5]}; "
            f"missing from corpus: {missing_in_corpus[:5]}."
        )

    records: list[dict[str, Any]] = []
    for segment_id, split_row in splits_by_id.items():
        corpus_row = corpus_by_id[segment_id]
        source = split_row["label_source"].strip()
        if corpus_row["label_source"].strip() != source:
            raise ValueError(f"label_source mismatch for {segment_id}.")
        try:
            label = int(split_row["label"])
            corpus_label = int(corpus_row["final_label"])
        except ValueError as error:
            raise ValueError(f"Invalid label for {segment_id}.") from error
        if label not in LABELS or corpus_label != label:
            raise ValueError(f"Label mismatch or unexpected label for {segment_id}.")
        if not corpus_row["segment_text"].strip():
            raise ValueError(f"Empty segment_text for {segment_id}.")

        human_ground_truth = split_row["human_ground_truth"].strip().lower()
        expected_human_flag = "no" if source == PSEUDO_LABEL_SOURCE else "yes"
        if human_ground_truth != expected_human_flag:
            raise ValueError(
                f"human_ground_truth disagrees with label_source for {segment_id}."
            )

        document = split_row["primary_document"].strip()
        if document not in metadata_by_file:
            raise ValueError(f"No document metadata for {document}.")
        document_metadata = metadata_by_file[document]
        authority = document_metadata["authority"].strip()
        issue_date = document_metadata["issue_date"].strip()
        if split_row["authority"].strip() != authority:
            raise ValueError(f"Authority mismatch for {document}.")
        if split_row["issue_date"].strip() != issue_date:
            raise ValueError(f"Issue-date mismatch for {document}.")

        record: dict[str, Any] = {
            "canonical_segment_id": segment_id,
            "segment_text": corpus_row["segment_text"],
            "true_label": label,
            "label_source": source,
            "human_ground_truth": human_ground_truth,
            "primary_document": document,
            "authority": authority,
            "issue_date": issue_date,
            "group_id": split_row["group_id"].strip(),
        }
        for split_column, _ in SPLITS:
            partition = split_row[split_column].strip()
            if partition not in {"train", "test"}:
                raise ValueError(
                    f"Unexpected {partition!r} in {split_column} for {segment_id}."
                )
            record[split_column] = partition
        records.append(record)

    return records


def validate_frozen_splits(
    records: list[dict[str, Any]],
) -> dict[str, Any]:
    if len(records) != 5060:
        raise ValueError(
            f"Expected 5,060 corpus rows from the frozen experiment inputs; "
            f"found {len(records)}."
        )

    for split_column in ("document_split", "chronological_split"):
        train_documents = {
            row["primary_document"]
            for row in records
            if row[split_column] == "train"
        }
        test_documents = {
            row["primary_document"]
            for row in records
            if row[split_column] == "test"
        }
        overlap = train_documents & test_documents
        if overlap:
            raise ValueError(
                f"{split_column} has primary documents on both sides: "
                f"{sorted(overlap)[:5]}"
            )

    authority_dates: dict[str, dict[str, list[str]]] = defaultdict(
        lambda: {"train": [], "test": []}
    )
    for row in records:
        if row["issue_date"]:
            authority_dates[row["authority"]][row["chronological_split"]].append(
                row["issue_date"]
            )
    for authority, partitions in authority_dates.items():
        if partitions["train"] and partitions["test"]:
            latest_train = max(partitions["train"])
            earliest_test = min(partitions["test"])
            if latest_train > earliest_test:
                raise ValueError(
                    f"Chronological dates overlap for {authority}: "
                    f"latest train {latest_train}, earliest test {earliest_test}."
                )

    chronological_train = [
        row for row in records if row["chronological_split"] == "train"
    ]
    undated_chronological_train = [
        row for row in chronological_train if not row["issue_date"]
    ]
    undated_documents_by_authority: dict[str, set[str]] = defaultdict(set)
    for row in undated_chronological_train:
        undated_documents_by_authority[row["authority"]].add(row["primary_document"])

    group_partitions: dict[str, set[str]] = defaultdict(set)
    for row in records:
        group_partitions[row["group_id"]].add(row["chronological_split"])
    crossing_groups = sorted(
        group_id for group_id, partitions in group_partitions.items()
        if len(partitions) > 1
    )

    return {
        "row_count": len(records),
        "unique_segment_count": len(
            {row["canonical_segment_id"] for row in records}
        ),
        "unique_primary_document_count": len(
            {row["primary_document"] for row in records}
        ),
        "unique_group_id_count": len({row["group_id"] for row in records}),
        "undated_chronological_train_rows": len(undated_chronological_train),
        "undated_chronological_train_documents_by_authority": {
            authority: len(documents)
            for authority, documents in sorted(
                undated_documents_by_authority.items()
            )
        },
        "chronological_cross_partition_group_ids": crossing_groups,
    }


def make_vectorizer(
    word_range: tuple[int, int], char_range: tuple[int, int]
) -> FeatureUnion:
    return FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    analyzer="word",
                    ngram_range=word_range,
                    lowercase=True,
                ),
            ),
            (
                "character",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=char_range,
                    lowercase=True,
                ),
            ),
        ],
        n_jobs=1,
    )


def make_classifier(c_value: float) -> LogisticRegression:
    return LogisticRegression(
        C=c_value,
        class_weight="balanced",
        max_iter=2000,
        random_state=MODEL_SEED,
        solver="liblinear",
    )


def metric_values(
    y_true: np.ndarray, y_predicted: np.ndarray
) -> dict[str, float]:
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true,
        y_predicted,
        labels=list(LABELS),
        zero_division=0,
    )
    result: dict[str, float] = {}
    for index, label in enumerate(LABELS):
        result[f"class_{label}_precision"] = float(precision[index])
        result[f"class_{label}_recall"] = float(recall[index])
        result[f"class_{label}_f1"] = float(f1[index])
    result["macro_f1"] = float(
        f1_score(
            y_true,
            y_predicted,
            labels=list(LABELS),
            average="macro",
            zero_division=0,
        )
    )
    result["class_2_recall"] = float(
        recall_score(y_true, y_predicted, pos_label=CLASS_2, zero_division=0)
    )
    result["accuracy"] = float(accuracy_score(y_true, y_predicted))
    return result


def bootstrap_intervals(
    metric_rows: list[dict[str, Any]], seed: int
) -> dict[str, list[float]]:
    by_document: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in metric_rows:
        by_document[row["primary_document"]].append(row)
    documents = sorted(by_document)
    if not documents:
        raise ValueError("No human-labelled test documents available for bootstrap.")

    rng = np.random.default_rng(seed)
    samples: dict[str, list[float]] = defaultdict(list)
    for _ in range(BOOTSTRAP_REPLICATES):
        sampled_documents = rng.choice(documents, size=len(documents), replace=True)
        sampled_rows = [
            row
            for document in sampled_documents
            for row in by_document[str(document)]
        ]
        y_true = np.asarray([row["true_label"] for row in sampled_rows], dtype=int)
        y_predicted = np.asarray(
            [row["predicted_label"] for row in sampled_rows], dtype=int
        )
        for metric, value in metric_values(y_true, y_predicted).items():
            samples[metric].append(value)

    return {
        metric: [
            float(np.quantile(values, 0.025)),
            float(np.quantile(values, 0.975)),
        ]
        for metric, values in sorted(samples.items())
    }


def choose_validation_groups(
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    split_name: str,
) -> tuple[set[str], int]:
    test_documents = {row["primary_document"] for row in test_rows}
    validation_pool = [
        row for row in training_rows
        if row["primary_document"] not in test_documents
    ]
    pool_documents = {row["primary_document"] for row in validation_pool}
    if len(pool_documents) < 2:
        raise ValueError(
            f"Not enough training-only document groups for {split_name} validation."
        )

    pool_labels = np.asarray(
        [row["true_label"] for row in validation_pool], dtype=int
    )
    pool_groups = np.asarray(
        [row["primary_document"] for row in validation_pool], dtype=str
    )
    for attempt in range(VALIDATION_SEED_ATTEMPTS):
        seed = VALIDATION_SEED_BASE + attempt
        splitter = GroupShuffleSplit(
            n_splits=1,
            test_size=VALIDATION_GROUP_FRACTION,
            random_state=seed,
        )
        _, validation_indices = next(
            splitter.split(np.zeros(len(validation_pool)), pool_labels, pool_groups)
        )
        validation_documents = set(pool_groups[validation_indices])
        validation_human_labels = {
            row["true_label"]
            for row in validation_pool
            if row["primary_document"] in validation_documents
            and row["label_source"] != PSEUDO_LABEL_SOURCE
        }
        if validation_human_labels == set(LABELS):
            return validation_documents, seed

    raise ValueError(
        f"Could not create a human validation set containing both classes "
        f"for {split_name} after {VALIDATION_SEED_ATTEMPTS} fixed seeds."
    )


def tune_hyperparameters(
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    split_name: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    validation_documents, validation_seed = choose_validation_groups(
        training_rows, test_rows, split_name
    )
    validation_rows = [
        row for row in training_rows
        if row["primary_document"] in validation_documents
    ]
    tuning_training_rows = [
        row for row in training_rows
        if row["primary_document"] not in validation_documents
    ]
    validation_metric_rows = [
        row for row in validation_rows
        if row["label_source"] != PSEUDO_LABEL_SOURCE
    ]

    best_params: dict[str, Any] | None = None
    best_score: tuple[float, float] | None = None
    candidate_results: list[dict[str, Any]] = []

    for word_range in WORD_NGRAM_RANGES:
        for char_range in CHAR_NGRAM_RANGES:
            vectorizer = make_vectorizer(word_range, char_range)
            tuning_features = vectorizer.fit_transform(
                [row["segment_text"] for row in tuning_training_rows]
            )
            validation_features = vectorizer.transform(
                [row["segment_text"] for row in validation_metric_rows]
            )
            training_labels = np.asarray(
                [row["true_label"] for row in tuning_training_rows], dtype=int
            )
            validation_labels = np.asarray(
                [row["true_label"] for row in validation_metric_rows], dtype=int
            )

            for c_value in C_VALUES:
                classifier = make_classifier(c_value)
                with warnings.catch_warnings():
                    warnings.simplefilter("error", ConvergenceWarning)
                    classifier.fit(tuning_features, training_labels)
                predicted = classifier.predict(validation_features)
                metrics = metric_values(validation_labels, predicted)
                score = (metrics["class_2_recall"], metrics["macro_f1"])
                params = {
                    "C": c_value,
                    "word_ngram_range": list(word_range),
                    "character_ngram_range": list(char_range),
                }
                candidate_results.append(
                    {
                        "parameters": params,
                        "validation_class_2_recall": metrics["class_2_recall"],
                        "validation_macro_f1": metrics["macro_f1"],
                    }
                )
                if best_score is None or score > best_score:
                    best_score = score
                    best_params = params

    if best_params is None or best_score is None:
        raise RuntimeError(f"No hyperparameter candidate evaluated for {split_name}.")

    validation_info = {
        "document_group_column": "primary_document",
        "validation_seed": validation_seed,
        "validation_group_count": len(validation_documents),
        "validation_row_count": len(validation_rows),
        "validation_human_metric_row_count": len(validation_metric_rows),
        "validation_objective": "class_2_recall_then_macro_f1",
        "selected_validation_class_2_recall": best_score[0],
        "selected_validation_macro_f1": best_score[1],
        "candidates": candidate_results,
    }
    return best_params, validation_info


def train_and_evaluate_split(
    records: list[dict[str, Any]],
    split_column: str,
    split_label: str,
    output_dir: Path,
    split_number: int,
) -> dict[str, Any]:
    training_rows = [row for row in records if row[split_column] == "train"]
    test_rows = [row for row in records if row[split_column] == "test"]
    if not training_rows or not test_rows:
        raise ValueError(f"{split_label} split has an empty train or test side.")

    print(f"[{split_label}] Tuning on grouped validation...")
    params, validation_info = tune_hyperparameters(
        training_rows, test_rows, split_label
    )

    vectorizer = make_vectorizer(
        tuple(params["word_ngram_range"]),
        tuple(params["character_ngram_range"]),
    )
    train_features = vectorizer.fit_transform(
        [row["segment_text"] for row in training_rows]
    )
    test_features = vectorizer.transform(
        [row["segment_text"] for row in test_rows]
    )
    classifier = make_classifier(params["C"])
    with warnings.catch_warnings():
        warnings.simplefilter("error", ConvergenceWarning)
        classifier.fit(
            train_features,
            np.asarray([row["true_label"] for row in training_rows], dtype=int),
        )

    predictions = classifier.predict(test_features)
    probabilities = classifier.predict_proba(test_features)
    class_2_index = list(classifier.classes_).index(CLASS_2)
    class_1_index = list(classifier.classes_).index(1)
    class_2_probabilities = probabilities[:, class_2_index]
    class_1_probabilities = probabilities[:, class_1_index]

    prediction_rows: list[dict[str, Any]] = []
    for index, row in enumerate(test_rows):
        predicted_label = int(predictions[index])
        predicted_probability = (
            class_1_probabilities[index]
            if predicted_label == 1
            else class_2_probabilities[index]
        )
        prediction_rows.append(
            {
                "split": split_label,
                "canonical_segment_id": row["canonical_segment_id"],
                "primary_document": row["primary_document"],
                "authority": row["authority"],
                "issue_date": row["issue_date"],
                "true_label": row["true_label"],
                "predicted_label": predicted_label,
                "probability": float(predicted_probability),
                "probability_class_1": float(class_1_probabilities[index]),
                "probability_class_2": float(class_2_probabilities[index]),
                "label_source": row["label_source"],
                "human_ground_truth": row["human_ground_truth"],
            }
        )

    prediction_path = output_dir / f"predictions_{split_label}.csv"
    prediction_columns = list(prediction_rows[0])
    with prediction_path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=prediction_columns)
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

    metric_rows = [
        row for row in prediction_rows
        if row["label_source"] != PSEUDO_LABEL_SOURCE
    ]
    if not metric_rows:
        raise ValueError(f"No human-labelled test rows for {split_label}.")
    y_true = np.asarray([row["true_label"] for row in metric_rows], dtype=int)
    y_predicted = np.asarray(
        [row["predicted_label"] for row in metric_rows], dtype=int
    )
    values = metric_values(y_true, y_predicted)
    confusion = confusion_matrix(y_true, y_predicted, labels=list(LABELS))
    bootstrap_seed = BOOTSTRAP_SEED_BASE + split_number
    intervals = bootstrap_intervals(metric_rows, bootstrap_seed)
    metrics = {
        key: {
            "estimate": value,
            "ci_95_document_bootstrap": intervals[key],
        }
        for key, value in values.items()
    }
    metrics["confusion_matrix"] = {
        "labels_in_order": list(LABELS),
        "rows_true_columns_predicted": confusion.tolist(),
    }

    print(
        f"[{split_label}] test rows={len(test_rows)}, "
        f"human metric rows={len(metric_rows)}, "
        f"Class 2 recall={values['class_2_recall']:.3f}"
    )
    return {
        "split_column": split_column,
        "test_row_count": len(test_rows),
        "human_test_metric_row_count": len(metric_rows),
        "human_test_document_count": len(
            {row["primary_document"] for row in metric_rows}
        ),
        "training_row_count": len(training_rows),
        "training_pseudo_label_row_count": sum(
            row["label_source"] == PSEUDO_LABEL_SOURCE for row in training_rows
        ),
        "selected_parameters": params,
        "validation": validation_info,
        "bootstrap": {
            "method": "document-grouped percentile bootstrap",
            "group_column": "primary_document",
            "replicates": BOOTSTRAP_REPLICATES,
            "seed": bootstrap_seed,
            "confidence_level": 0.95,
        },
        "metrics_on_human_test_rows_only": metrics,
        "predictions_file": prediction_path.name,
    }


def comparison_rows(results: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    random_metrics = results["random"]["metrics_on_human_test_rows_only"]
    summary: list[dict[str, Any]] = []
    for split_label in ("random", "document", "chronological"):
        metrics = results[split_label]["metrics_on_human_test_rows_only"]
        row: dict[str, Any] = {
            "split": split_label,
            "human_test_metric_rows": results[split_label][
                "human_test_metric_row_count"
            ],
            "human_test_documents": results[split_label][
                "human_test_document_count"
            ],
        }
        for name in (
            "accuracy",
            "macro_f1",
            "class_2_recall",
            "class_1_precision",
            "class_1_recall",
            "class_1_f1",
            "class_2_precision",
            "class_2_f1",
        ):
            row[name] = metrics[name]["estimate"]
            row[f"{name}_ci_95"] = metrics[name]["ci_95_document_bootstrap"]
            if split_label != "random":
                row[f"{name}_difference_vs_random"] = (
                    metrics[name]["estimate"] - random_metrics[name]["estimate"]
                )
        summary.append(row)
    return summary


def write_summary(
    path: Path,
    results: dict[str, dict[str, Any]],
    summary_rows: list[dict[str, Any]],
    validation: dict[str, Any],
) -> None:
    lines = [
        "# TF-IDF + Logistic Regression Baseline",
        "",
        "## Experiment",
        "",
        "- Baseline: combined word and `char_wb` TF-IDF features with balanced logistic regression.",
        "- The frozen train/test assignments were used unchanged for random (diagnostic), document-disjoint (primary), and chronological-within-authority splits.",
        "- All frozen training rows were used, including pseudo-labelled training rows. Test metrics use only rows whose `label_source` is not `model_pseudo_label`.",
        "- Hyperparameters were selected using human-labelled rows in a grouped validation set carved from the training side; Class 2 recall was primary and macro-F1 broke ties.",
        "- Probabilities and predictions for every test row are in the split-specific CSVs; pseudo-labelled test rows are included there but excluded from metrics.",
        "",
        "## Results",
        "",
        "| Split | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) | Accuracy delta vs random | Macro-F1 delta vs random | Class 2 recall delta vs random |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for row in summary_rows:
        metrics = results[row["split"]]["metrics_on_human_test_rows_only"]
        accuracy_ci = metrics["accuracy"]["ci_95_document_bootstrap"]
        macro_ci = metrics["macro_f1"]["ci_95_document_bootstrap"]
        class2_ci = metrics["class_2_recall"]["ci_95_document_bootstrap"]
        accuracy_delta = row.get("accuracy_difference_vs_random")
        macro_delta = row.get("macro_f1_difference_vs_random")
        class2_delta = row.get("class_2_recall_difference_vs_random")
        lines.append(
            "| {split} | {rows} | {accuracy:.3f} ({accuracy_low:.3f}, {accuracy_high:.3f}) "
            "| {macro:.3f} ({macro_low:.3f}, {macro_high:.3f}) "
            "| {class2:.3f} ({class2_low:.3f}, {class2_high:.3f}) "
            "| {accuracy_delta} | {macro_delta} | {class2_delta} |".format(
                split=row["split"],
                rows=row["human_test_metric_rows"],
                accuracy=metrics["accuracy"]["estimate"],
                accuracy_low=accuracy_ci[0],
                accuracy_high=accuracy_ci[1],
                macro=metrics["macro_f1"]["estimate"],
                macro_low=macro_ci[0],
                macro_high=macro_ci[1],
                class2=metrics["class_2_recall"]["estimate"],
                class2_low=class2_ci[0],
                class2_high=class2_ci[1],
                accuracy_delta=(
                    "—" if accuracy_delta is None
                    else f"{accuracy_delta:+.3f}"
                ),
                macro_delta=(
                    "—" if macro_delta is None else f"{macro_delta:+.3f}"
                ),
                class2_delta=(
                    "-" if class2_delta is None else f"{class2_delta:+.3f}"
                ),
            )
        )

    lines.extend(
        [
            "",
            "Deltas are the split estimate minus the random-split estimate, in metric points; the random split is diagnostic and the document-disjoint split is primary.",
            "",
            "## Frozen split caveats",
            "",
        ]
    )
    undated_by_authority = validation[
        "undated_chronological_train_documents_by_authority"
    ]
    sindh_undated_docs = undated_by_authority.get("Sindh", 0)
    sindh_undated_rows = sum(
        1
        for row in validation["records"]
        if row["authority"] == "Sindh"
        and row["chronological_split"] == "train"
        and not row["issue_date"]
    )
    crossing_groups = validation["chronological_cross_partition_group_ids"]
    lines.append(
        f"- {sindh_undated_docs} undated Sindh documents ({sindh_undated_rows} rows) "
        "are assigned to chronological training in the frozen file; they were retained as assigned."
    )
    lines.append(
        f"- {len(crossing_groups)} `group_id` template groups cross chronological train/test "
        f"({', '.join(crossing_groups)}); assignments were not revised."
    )
    lines.extend(
        [
            "- Leave-one-source-out evaluation is intentionally out of scope for this baseline and is reserved for the later all-model comparison.",
            "",
            "## Reproducibility",
            "",
            f"- Fixed random seed: {RANDOM_SEED}; validation seeds begin at {VALIDATION_SEED_BASE} and use the first deterministic group carve-out containing both human-labelled classes.",
            f"- Bootstrap: {BOOTSTRAP_REPLICATES} document-grouped resamples per split; seeds are recorded in `metrics.json`.",
            f"- Runtime versions: Python {__import__('sys').version.split()[0]}, NumPy {np.__version__}, scikit-learn {sklearn.__version__}.",
            "",
            "Detailed per-class metrics, confusion matrices, confidence intervals, tuning results, counts, and split-side-by-side comparisons are in `metrics.json`.",
        ]
    )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    random.seed(RANDOM_SEED)
    np.random.seed(RANDOM_SEED)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    records = load_records()
    validation = validate_frozen_splits(records)
    validation["records"] = records
    print(
        f"Validated {len(records)} frozen rows across "
        f"{validation['unique_primary_document_count']} primary documents."
    )

    results: dict[str, dict[str, Any]] = {}
    for split_number, (split_column, split_label) in enumerate(SPLITS):
        results[split_label] = train_and_evaluate_split(
            records,
            split_column,
            split_label,
            OUTPUT_DIR,
            split_number,
        )

    side_by_side = comparison_rows(results)
    output = {
        "experiment": "baseline_tfidf_word_char_logistic_regression",
        "corpus_file": CORPUS_PATH.name,
        "frozen_splits_file": SPLITS_PATH.name,
        "metadata_file": METADATA_PATH.name,
        "label_mapping": {
            "1": "General Weather Concern",
            "2": "Travel-Impact Warning",
        },
        "metric_test_filter": "label_source != model_pseudo_label",
        "training_rows": "all frozen training rows, including pseudo-labelled rows",
        "reproducibility": {
            "random_seed": RANDOM_SEED,
            "validation_seed_base": VALIDATION_SEED_BASE,
            "validation_seed_attempts": VALIDATION_SEED_ATTEMPTS,
            "validation_group_fraction": VALIDATION_GROUP_FRACTION,
            "model_seed": MODEL_SEED,
            "bootstrap_seed_base": BOOTSTRAP_SEED_BASE,
            "bootstrap_replicates": BOOTSTRAP_REPLICATES,
            "python_version": __import__("sys").version.split()[0],
            "numpy_version": np.__version__,
            "scikit_learn_version": sklearn.__version__,
        },
        "data_validation": {
            key: value
            for key, value in validation.items()
            if key != "records"
        },
        "split_results": results,
        "comparison_summary": side_by_side,
    }
    metrics_path = OUTPUT_DIR / "metrics.json"
    metrics_path.write_text(
        json.dumps(output, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    write_summary(
        OUTPUT_DIR / "summary.md",
        results,
        side_by_side,
        validation,
    )
    print(f"Metrics: {metrics_path}")
    print(f"Summary: {OUTPUT_DIR / 'summary.md'}")


if __name__ == "__main__":
    main()
