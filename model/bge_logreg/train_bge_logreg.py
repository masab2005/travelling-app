import csv
import hashlib
import json
import os
import random
import warnings
from collections import defaultdict
from pathlib import Path
from typing import Any

import numpy as np
import sklearn
import torch
from sentence_transformers import SentenceTransformer
from sklearn.exceptions import ConvergenceWarning
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_recall_fscore_support,
    recall_score,
)
from sklearn.model_selection import GroupShuffleSplit
from huggingface_hub import model_info, snapshot_download


EXPERIMENT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = EXPERIMENT_DIR.parent
CORPUS_PATH = PROJECT_ROOT / "fyp_labelling_v1.csv"
METADATA_PATH = PROJECT_ROOT / "fyp_document_metadata.csv"
SPLITS_PATH = PROJECT_ROOT / "fyp_splits_frozen.csv"
BASELINE_METRICS_PATH = PROJECT_ROOT / "tfidf_logreg" / "metrics.json"
OUTPUT_DIR = EXPERIMENT_DIR

MODEL_ID = "BAAI/bge-base-en-v1.5"
MODEL_REVISION = "main"
MODEL_DIMENSION = 768
EMBEDDING_BATCH_SIZE = 32
TORCH_CPU_THREADS = min(8, os.cpu_count() or 1)
EMBEDDING_CACHE_PATH = OUTPUT_DIR / "bge_base_en_v1_5_embeddings.npz"
EMBEDDING_MANIFEST_PATH = OUTPUT_DIR / "embedding_cache_manifest.json"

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
C_VALUES = (0.1, 1.0, 10.0)
SPLITS = (
    ("random_split", "random"),
    ("document_split", "document"),
    ("chronological_split", "chronological"),
)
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
    splits_by_id = unique_index(split_rows, "canonical_segment_id", SPLITS_PATH.name)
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
        text = corpus_row["segment_text"]
        if not text.strip():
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
            "segment_text": text,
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

    if len(records) != 5060:
        raise ValueError(f"Expected 5,060 frozen rows; found {len(records)}.")
    return records


def validate_frozen_splits(records: list[dict[str, Any]]) -> dict[str, Any]:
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

    undated_train_rows = [
        row
        for row in records
        if row["chronological_split"] == "train" and not row["issue_date"]
    ]
    undated_documents_by_authority: dict[str, set[str]] = defaultdict(set)
    for row in undated_train_rows:
        undated_documents_by_authority[row["authority"]].add(row["primary_document"])

    groups_by_partition: dict[str, set[str]] = defaultdict(set)
    for row in records:
        groups_by_partition[row["group_id"]].add(row["chronological_split"])
    crossing_groups = sorted(
        group_id
        for group_id, partitions in groups_by_partition.items()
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
        "undated_chronological_train_rows": len(undated_train_rows),
        "undated_chronological_train_documents_by_authority": {
            authority: len(documents)
            for authority, documents in sorted(
                undated_documents_by_authority.items()
            )
        },
        "chronological_cross_partition_group_ids": crossing_groups,
    }


def corpus_digest(records: list[dict[str, Any]]) -> str:
    digest = hashlib.sha256()
    for row in records:
        digest.update(row["canonical_segment_id"].encode("utf-8"))
        digest.update(b"\0")
        digest.update(row["segment_text"].encode("utf-8"))
        digest.update(b"\n")
    return digest.hexdigest()


def read_embedding_manifest() -> dict[str, Any] | None:
    if not EMBEDDING_MANIFEST_PATH.exists():
        return None
    with EMBEDDING_MANIFEST_PATH.open(encoding="utf-8") as file:
        manifest = json.load(file)
    if manifest.get("model_id") != MODEL_ID:
        return None
    revision = manifest.get("model_revision")
    if not isinstance(revision, str) or not revision:
        raise ValueError("Embedding cache manifest has no model revision.")
    return manifest


def load_valid_embedding_cache(
    records: list[dict[str, Any]], digest: str
) -> tuple[np.ndarray, dict[str, Any]] | None:
    if not EMBEDDING_CACHE_PATH.exists() or not EMBEDDING_MANIFEST_PATH.exists():
        return None

    manifest = read_embedding_manifest()
    if manifest is None:
        return None
    with np.load(EMBEDDING_CACHE_PATH, allow_pickle=False) as cached:
        cached_ids = cached["canonical_segment_ids"].astype(str)
        embeddings = np.asarray(cached["embeddings"], dtype=np.float32)

    expected_ids = np.asarray(
        [row["canonical_segment_id"] for row in records], dtype=str
    )
    expected_norms = np.linalg.norm(embeddings, axis=1)
    valid = (
        manifest.get("schema_version") == 1
        and manifest.get("text_and_id_sha256") == digest
        and manifest.get("raw_text_as_is") is True
        and manifest.get("l2_normalized") is True
        and manifest.get("embedding_dimension") == MODEL_DIMENSION
        and np.array_equal(cached_ids, expected_ids)
        and embeddings.shape == (len(records), MODEL_DIMENSION)
        and np.isfinite(embeddings).all()
        and np.allclose(expected_norms, 1.0, atol=1e-4)
    )
    if not valid:
        print("Embedding cache metadata or contents do not match; recomputing it.")
        return None
    return embeddings, manifest


def resolve_model_snapshot(
    manifest: dict[str, Any] | None,
) -> tuple[Path, str]:
    if manifest is not None:
        revision = manifest["model_revision"]
    else:
        revision = model_info(MODEL_ID, revision=MODEL_REVISION).sha
        if not revision:
            raise RuntimeError(f"Could not resolve a commit for {MODEL_ID}.")
    snapshot_path = Path(
        snapshot_download(repo_id=MODEL_ID, revision=revision)
    )
    resolved_revision = snapshot_path.name
    if resolved_revision != revision:
        raise RuntimeError(
            f"Requested BGE revision {revision}, resolved {resolved_revision}."
        )
    return snapshot_path, resolved_revision


def write_embedding_cache(
    records: list[dict[str, Any]],
    embeddings: np.ndarray,
    digest: str,
    revision: str,
) -> dict[str, Any]:
    temporary_cache = EMBEDDING_CACHE_PATH.with_suffix(".npz.part")
    with temporary_cache.open("wb") as file:
        np.savez_compressed(
            file,
            canonical_segment_ids=np.asarray(
                [row["canonical_segment_id"] for row in records], dtype=str
            ),
            embeddings=embeddings.astype(np.float32, copy=False),
        )
    os.replace(temporary_cache, EMBEDDING_CACHE_PATH)

    manifest = {
        "schema_version": 1,
        "model_id": MODEL_ID,
        "model_revision": revision,
        "raw_text_as_is": True,
        "instruction_prefix": None,
        "pooling": "Sentence-Transformers model configuration",
        "l2_normalized": True,
        "embedding_dimension": int(embeddings.shape[1]),
        "dtype": "float32",
        "segment_count": len(records),
        "text_and_id_sha256": digest,
        "batch_size": EMBEDDING_BATCH_SIZE,
        "embedding_batch_order": "ascending text length, then canonical_segment_id",
        "device": "cpu",
        "torch_cpu_threads": torch.get_num_threads(),
        "sentence_transformers_version": __import__(
            "sentence_transformers"
        ).__version__,
        "torch_version": torch.__version__,
        "numpy_version": np.__version__,
    }
    temporary_manifest = EMBEDDING_MANIFEST_PATH.with_suffix(".json.part")
    temporary_manifest.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    os.replace(temporary_manifest, EMBEDDING_MANIFEST_PATH)
    return manifest


def get_embeddings(
    records: list[dict[str, Any]],
) -> tuple[np.ndarray, dict[str, Any]]:
    digest = corpus_digest(records)
    cached = load_valid_embedding_cache(records, digest)
    if cached is not None:
        print(
            f"Loaded {len(records)} L2-normalized embeddings from "
            f"{EMBEDDING_CACHE_PATH.name}."
        )
        return cached

    existing_manifest = read_embedding_manifest()
    snapshot_path, revision = resolve_model_snapshot(existing_manifest)
    print(f"Loading frozen {MODEL_ID} at revision {revision} on CPU...")
    encoder = SentenceTransformer(str(snapshot_path), device="cpu")
    encoder.eval()
    for parameter in encoder.parameters():
        parameter.requires_grad_(False)
    if encoder.get_embedding_dimension() != MODEL_DIMENSION:
        raise ValueError(
            "Unexpected BGE embedding dimension: "
            f"{encoder.get_embedding_dimension()}."
        )

    texts = [row["segment_text"] for row in records]
    embedding_order = sorted(
        range(len(records)),
        key=lambda index: (
            len(texts[index]),
            records[index]["canonical_segment_id"],
        ),
    )
    ordered_texts = [texts[index] for index in embedding_order]
    print(f"Encoding {len(ordered_texts)} raw segments on CPU...")
    with torch.inference_mode():
        ordered_embeddings = encoder.encode(
            ordered_texts,
            batch_size=EMBEDDING_BATCH_SIZE,
            show_progress_bar=False,
            convert_to_numpy=True,
            normalize_embeddings=True,
        )
    ordered_embeddings = np.asarray(ordered_embeddings, dtype=np.float32)
    embeddings = np.empty((len(records), MODEL_DIMENSION), dtype=np.float32)
    embeddings[np.asarray(embedding_order, dtype=int)] = ordered_embeddings
    if embeddings.shape != (len(records), MODEL_DIMENSION):
        raise ValueError(f"Unexpected embedding array shape: {embeddings.shape}.")
    if not np.isfinite(embeddings).all():
        raise ValueError("BGE produced non-finite embedding values.")
    if not np.allclose(np.linalg.norm(embeddings, axis=1), 1.0, atol=1e-4):
        raise ValueError("BGE embeddings are not L2-normalized.")

    manifest = write_embedding_cache(records, embeddings, digest, revision)
    print(f"Cached embeddings: {EMBEDDING_CACHE_PATH}")
    return embeddings, manifest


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
        row
        for row in training_rows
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


def make_classifier(c_value: float) -> LogisticRegression:
    return LogisticRegression(
        C=c_value,
        class_weight="balanced",
        max_iter=2000,
        random_state=MODEL_SEED,
        solver="liblinear",
    )


def row_indices(
    rows: list[dict[str, Any]], index_by_id: dict[str, int]
) -> np.ndarray:
    return np.asarray(
        [index_by_id[row["canonical_segment_id"]] for row in rows],
        dtype=int,
    )


def tune_c_value(
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    embeddings: np.ndarray,
    index_by_id: dict[str, int],
    split_name: str,
) -> tuple[float, dict[str, Any]]:
    validation_documents, validation_seed = choose_validation_groups(
        training_rows, test_rows, split_name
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

    x_train = embeddings[row_indices(tuning_training_rows, index_by_id)]
    y_train = np.asarray(
        [row["true_label"] for row in tuning_training_rows], dtype=int
    )
    x_validation = embeddings[row_indices(validation_metric_rows, index_by_id)]
    y_validation = np.asarray(
        [row["true_label"] for row in validation_metric_rows], dtype=int
    )

    candidates: list[dict[str, Any]] = []
    best_c: float | None = None
    best_score: tuple[float, float] | None = None
    for c_value in C_VALUES:
        classifier = make_classifier(c_value)
        with warnings.catch_warnings():
            warnings.simplefilter("error", ConvergenceWarning)
            classifier.fit(x_train, y_train)
        predictions = classifier.predict(x_validation)
        metrics = metric_values(y_validation, predictions)
        score = (metrics["class_2_recall"], metrics["macro_f1"])
        candidates.append(
            {
                "C": c_value,
                "validation_class_2_recall": metrics["class_2_recall"],
                "validation_macro_f1": metrics["macro_f1"],
            }
        )
        if best_score is None or score > best_score:
            best_c = c_value
            best_score = score

    if best_c is None or best_score is None:
        raise RuntimeError(f"No C values evaluated for {split_name}.")
    validation_info = {
        "document_group_column": "primary_document",
        "validation_seed": validation_seed,
        "validation_group_count": len(validation_documents),
        "validation_row_count": len(validation_rows),
        "validation_human_metric_row_count": len(validation_metric_rows),
        "validation_objective": "class_2_recall_then_macro_f1",
        "selected_validation_class_2_recall": best_score[0],
        "selected_validation_macro_f1": best_score[1],
        "candidates": candidates,
    }
    return best_c, validation_info


def load_baseline_results() -> dict[str, Any]:
    if not BASELINE_METRICS_PATH.is_file():
        raise FileNotFoundError(
            f"Baseline metrics are required for the comparison summary: "
            f"{BASELINE_METRICS_PATH}"
        )
    with BASELINE_METRICS_PATH.open(encoding="utf-8") as file:
        baseline = json.load(file)
    for split in ("random", "document", "chronological"):
        metrics = baseline["split_results"][split][
            "metrics_on_human_test_rows_only"
        ]
        for name in ("accuracy", "macro_f1", "class_2_recall"):
            if "estimate" not in metrics[name]:
                raise ValueError(
                    f"Baseline metrics lack {name} estimate for {split}."
                )
    return baseline


def evaluate_split(
    records: list[dict[str, Any]],
    embeddings: np.ndarray,
    index_by_id: dict[str, int],
    split_column: str,
    split_label: str,
    split_number: int,
    baseline: dict[str, Any],
) -> dict[str, Any]:
    training_rows = [row for row in records if row[split_column] == "train"]
    test_rows = [row for row in records if row[split_column] == "test"]
    if not training_rows or not test_rows:
        raise ValueError(f"{split_label} split has an empty train or test side.")

    print(f"[{split_label}] Tuning C on grouped validation...")
    best_c, validation_info = tune_c_value(
        training_rows,
        test_rows,
        embeddings,
        index_by_id,
        split_label,
    )

    train_indices = row_indices(training_rows, index_by_id)
    test_indices = row_indices(test_rows, index_by_id)
    classifier = make_classifier(best_c)
    with warnings.catch_warnings():
        warnings.simplefilter("error", ConvergenceWarning)
        classifier.fit(
            embeddings[train_indices],
            np.asarray([row["true_label"] for row in training_rows], dtype=int),
        )

    predictions = classifier.predict(embeddings[test_indices])
    probabilities = classifier.predict_proba(embeddings[test_indices])
    class_1_index = list(classifier.classes_).index(1)
    class_2_index = list(classifier.classes_).index(CLASS_2)
    prediction_rows: list[dict[str, Any]] = []
    for index, row in enumerate(test_rows):
        predicted_label = int(predictions[index])
        probability_class_1 = float(probabilities[index, class_1_index])
        probability_class_2 = float(probabilities[index, class_2_index])
        prediction_rows.append(
            {
                "split": split_label,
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
            }
        )

    prediction_path = OUTPUT_DIR / f"predictions_{split_label}.csv"
    with prediction_path.open("w", encoding="utf-8", newline="") as file:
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

    metric_rows = [
        row
        for row in prediction_rows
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
    metrics: dict[str, Any] = {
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

    baseline_metrics = baseline["split_results"][split_label][
        "metrics_on_human_test_rows_only"
    ]
    baseline_comparison = {
        name: {
            "baseline_estimate": baseline_metrics[name]["estimate"],
            "bge_estimate": metrics[name]["estimate"],
            "bge_minus_baseline": (
                metrics[name]["estimate"] - baseline_metrics[name]["estimate"]
            ),
        }
        for name in ("accuracy", "macro_f1", "class_2_recall")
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
        "selected_parameters": {"C": best_c},
        "validation": validation_info,
        "bootstrap": {
            "method": "document-grouped percentile bootstrap",
            "group_column": "primary_document",
            "replicates": BOOTSTRAP_REPLICATES,
            "seed": bootstrap_seed,
            "confidence_level": 0.95,
        },
        "metrics_on_human_test_rows_only": metrics,
        "baseline_comparison": baseline_comparison,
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
    comparison: list[dict[str, Any]],
    baseline: dict[str, Any],
    embedding_manifest: dict[str, Any],
    split_validation: dict[str, Any],
) -> None:
    lines = [
        "# BGE + Logistic Regression Experiment",
        "",
        "## Protocol",
        "",
        f"- Frozen encoder: `{MODEL_ID}` at revision `{embedding_manifest['model_revision']}`; only logistic regression was trained.",
        "- Raw segment text was embedded as-is with no retrieval instruction prefix; L2 normalization was enabled.",
        "- The frozen random (diagnostic), document-disjoint (primary), and chronological-within-authority assignments were used unchanged.",
        "- All frozen training rows, including pseudo-labelled rows, were used. Test metrics use only rows whose `label_source` is not `model_pseudo_label`.",
        "- C was selected on grouped validation using Class 2 recall, then macro-F1 as tie-break; test rows were not used for tuning.",
        "- Predictions are saved for every test row, including pseudo-labelled rows; those rows are excluded from reported test metrics.",
        "",
        "## BGE results by split",
        "",
        "| Split | Human test rows | Accuracy (95% CI) | Macro-F1 (95% CI) | Class 2 recall (95% CI) | Accuracy delta vs random | Macro-F1 delta vs random | Class 2 recall delta vs random |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for row in comparison:
        metrics = results[row["split"]]["metrics_on_human_test_rows_only"]
        accuracy_ci = metrics["accuracy"]["ci_95_document_bootstrap"]
        macro_ci = metrics["macro_f1"]["ci_95_document_bootstrap"]
        class2_ci = metrics["class_2_recall"]["ci_95_document_bootstrap"]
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
                    "-"
                    if row.get("accuracy_difference_vs_random") is None
                    else f"{row['accuracy_difference_vs_random']:+.3f}"
                ),
                macro_delta=(
                    "-"
                    if row.get("macro_f1_difference_vs_random") is None
                    else f"{row['macro_f1_difference_vs_random']:+.3f}"
                ),
                class2_delta=(
                    "-"
                    if row.get("class_2_recall_difference_vs_random") is None
                    else f"{row['class_2_recall_difference_vs_random']:+.3f}"
                ),
            )
        )

    lines.extend(
        [
            "",
            "## Comparison with TF-IDF + Logistic Regression",
            "",
            "| Split | Metric | TF-IDF + logistic regression | BGE + logistic regression | BGE minus baseline |",
            "|---|---|---:|---:|---:|",
        ]
    )
    for split_label in ("random", "document", "chronological"):
        baseline_metrics = baseline["split_results"][split_label][
            "metrics_on_human_test_rows_only"
        ]
        bge_metrics = results[split_label]["metrics_on_human_test_rows_only"]
        for metric_name, display_name in (
            ("accuracy", "Accuracy"),
            ("macro_f1", "Macro-F1"),
            ("class_2_recall", "Class 2 recall"),
        ):
            baseline_value = baseline_metrics[metric_name]["estimate"]
            bge_value = bge_metrics[metric_name]["estimate"]
            lines.append(
                f"| {split_label} | {display_name} | {baseline_value:.3f} "
                f"| {bge_value:.3f} | {bge_value - baseline_value:+.3f} |"
            )
    lines.extend(
        [
            "",
            "Comparison uses the same frozen test rows and metric definitions. Deltas are BGE estimates minus baseline estimates.",
            "",
            "## Frozen split caveats",
            "",
        ]
    )
    undated_by_authority = split_validation[
        "undated_chronological_train_documents_by_authority"
    ]
    sindh_undated_documents = undated_by_authority.get("Sindh", 0)
    sindh_undated_rows = sum(
        1
        for row in split_validation["records"]
        if row["authority"] == "Sindh"
        and row["chronological_split"] == "train"
        and not row["issue_date"]
    )
    crossing_groups = split_validation["chronological_cross_partition_group_ids"]
    lines.append(
        f"- {sindh_undated_documents} undated Sindh documents "
        f"({sindh_undated_rows} rows) remain assigned to chronological training."
    )
    lines.append(
        f"- {len(crossing_groups)} `group_id` template groups cross chronological train/test "
        f"({', '.join(crossing_groups)}); the frozen assignments were not changed."
    )
    lines.extend(
        [
            "- Leave-one-source-out evaluation is intentionally out of scope for this model comparison.",
            "",
            "## Reproducibility",
            "",
            f"- Seeds match the baseline: random `{RANDOM_SEED}`, logistic regression `{MODEL_SEED}`, and bootstrap base `{BOOTSTRAP_SEED_BASE}`.",
            f"- Bootstrap: {BOOTSTRAP_REPLICATES} document-grouped resamples per split; split-specific seeds are in `metrics.json`.",
            f"- Embedding cache: `{EMBEDDING_CACHE_PATH.name}` with provenance in `{EMBEDDING_MANIFEST_PATH.name}`.",
            f"- Runtime versions: Python {__import__('sys').version.split()[0]}, Sentence-Transformers {embedding_manifest['sentence_transformers_version']}, PyTorch {embedding_manifest['torch_version']}, NumPy {np.__version__}, scikit-learn {sklearn.__version__}.",
            "",
            "Per-class metrics, confusion matrices, confidence intervals, tuning records, and comparison values are in `metrics.json`.",
        ]
    )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    random.seed(RANDOM_SEED)
    np.random.seed(RANDOM_SEED)
    torch.manual_seed(RANDOM_SEED)
    torch.set_num_threads(TORCH_CPU_THREADS)
    torch.set_num_interop_threads(min(4, TORCH_CPU_THREADS))
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    records = load_records()
    split_validation = validate_frozen_splits(records)
    split_validation["records"] = records
    print(
        f"Validated {len(records)} frozen rows across "
        f"{split_validation['unique_primary_document_count']} primary documents."
    )

    embeddings, embedding_manifest = get_embeddings(records)
    index_by_id = {
        row["canonical_segment_id"]: index for index, row in enumerate(records)
    }
    baseline = load_baseline_results()
    results: dict[str, dict[str, Any]] = {}
    for split_number, (split_column, split_label) in enumerate(SPLITS):
        results[split_label] = evaluate_split(
            records,
            embeddings,
            index_by_id,
            split_column,
            split_label,
            split_number,
            baseline,
        )

    side_by_side = comparison_rows(results)
    output = {
        "experiment": "bge_base_en_v1_5_frozen_embeddings_logistic_regression",
        "corpus_file": CORPUS_PATH.name,
        "frozen_splits_file": SPLITS_PATH.name,
        "metadata_file": METADATA_PATH.name,
        "baseline_metrics_file": str(BASELINE_METRICS_PATH.relative_to(PROJECT_ROOT)),
        "label_mapping": {
            "1": "General Weather Concern",
            "2": "Travel-Impact Warning",
        },
        "metric_test_filter": "label_source != model_pseudo_label",
        "training_rows": "all frozen training rows, including pseudo-labelled rows",
        "embedding_model": embedding_manifest,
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
            "torch_version": torch.__version__,
        },
        "data_validation": {
            key: value
            for key, value in split_validation.items()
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
        baseline,
        embedding_manifest,
        split_validation,
    )
    print(f"Metrics: {metrics_path}")
    print(f"Summary: {OUTPUT_DIR / 'summary.md'}")


if __name__ == "__main__":
    main()
