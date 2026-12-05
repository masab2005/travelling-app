"""Train the frozen BGE + logistic-regression model used by the app."""

from __future__ import annotations

import csv
import hashlib
import os
from datetime import datetime
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import torch
from huggingface_hub import snapshot_download
from sentence_transformers import SentenceTransformer

from train_bge_logreg import (
    EMBEDDING_CACHE_PATH,
    EMBEDDING_MANIFEST_PATH,
    EMBEDDING_BATCH_SIZE,
    LABELS,
    MODEL_DIMENSION,
    MODEL_ID,
    MODEL_SEED,
    TORCH_CPU_THREADS,
    corpus_digest,
    load_records,
    load_valid_embedding_cache,
    make_classifier,
)


MODEL_ROOT = Path(__file__).resolve().parents[1]
APP_MODEL_DIR = MODEL_ROOT / "severity_classifier"
AUGMENTATION_PATH = MODEL_ROOT / "augmentation_set_2026-12-05.csv"
CANDIDATE_MODEL_PATH = APP_MODEL_DIR / "bge_severity_model.candidate.joblib"
ENCODER_REVISION = "a5beb1e3e68b9ab74eb54cfd186867f64f240e1a"
APP_C = 10.0
UNCERTAINTY_BAND = 0.15
EXPECTED_AUGMENTATION_ROWS = 318


def load_verified_embeddings(
    records: list[dict[str, Any]],
) -> tuple[np.ndarray, dict[str, Any]]:
    import json

    with EMBEDDING_MANIFEST_PATH.open(encoding="utf-8") as manifest_file:
        manifest = json.load(manifest_file)

    expected_digest = corpus_digest(records)
    if (
        manifest.get("model_id") != MODEL_ID
        or manifest.get("model_revision") != ENCODER_REVISION
        or manifest.get("raw_text_as_is") is not True
        or manifest.get("instruction_prefix") is not None
        or manifest.get("l2_normalized") is not True
        or manifest.get("embedding_dimension") != MODEL_DIMENSION
        or manifest.get("segment_count") != len(records)
        or manifest.get("text_and_id_sha256") != expected_digest
    ):
        raise ValueError(
            "The BGE embedding manifest does not match the app training data "
            "and required encoder settings."
        )

    cached = load_valid_embedding_cache(records, expected_digest)
    if cached is None:
        raise ValueError(
            f"The verified BGE embedding cache is missing or invalid: "
            f"{EMBEDDING_CACHE_PATH}"
        )
    embeddings, validated_manifest = cached
    if embeddings.shape != (len(records), MODEL_DIMENSION):
        raise ValueError(
            f"Expected {len(records)} embeddings of dimension "
            f"{MODEL_DIMENSION}, found {embeddings.shape}."
        )
    return embeddings, validated_manifest


def load_augmentation_rows() -> list[dict[str, Any]]:
    with AUGMENTATION_PATH.open(encoding="utf-8-sig", newline="") as input_file:
        reader = csv.DictReader(input_file)
        required_columns = {"sentence", "label"}
        missing_columns = required_columns - set(reader.fieldnames or ())
        if missing_columns:
            raise ValueError(
                f"Augmentation CSV is missing columns: {sorted(missing_columns)}"
            )
        source_rows = list(reader)

    if len(source_rows) != EXPECTED_AUGMENTATION_ROWS:
        raise ValueError(
            f"Expected {EXPECTED_AUGMENTATION_ROWS} augmentation rows, "
            f"found {len(source_rows)}."
        )

    rows: list[dict[str, Any]] = []
    for row in source_rows:
        sentence = row["sentence"]
        if not sentence.strip():
            raise ValueError("Augmentation rows must contain non-empty sentences.")
        try:
            label = int(row["label"])
        except (TypeError, ValueError) as error:
            raise ValueError("Augmentation labels must be integers.") from error
        if label not in LABELS:
            raise ValueError(f"Unexpected augmentation label: {label}.")
        rows.append({"sentence": sentence, "label": label})
    return rows


def encode_augmentation_rows(rows: list[dict[str, Any]]) -> np.ndarray:
    snapshot_path = Path(
        snapshot_download(repo_id=MODEL_ID, revision=ENCODER_REVISION)
    )
    if snapshot_path.name != ENCODER_REVISION:
        raise RuntimeError(
            f"Expected BGE revision {ENCODER_REVISION}, "
            f"resolved {snapshot_path.name}."
        )

    torch.set_num_threads(TORCH_CPU_THREADS)
    encoder = SentenceTransformer(str(snapshot_path), device="cpu")
    encoder.eval()
    for parameter in encoder.parameters():
        parameter.requires_grad_(False)

    with torch.inference_mode():
        embeddings = encoder.encode(
            [row["sentence"] for row in rows],
            batch_size=EMBEDDING_BATCH_SIZE,
            show_progress_bar=False,
            convert_to_numpy=True,
            normalize_embeddings=True,
        )
    embeddings = np.asarray(embeddings, dtype=np.float32)
    if (
        embeddings.shape != (len(rows), MODEL_DIMENSION)
        or not np.isfinite(embeddings).all()
        or not np.allclose(np.linalg.norm(embeddings, axis=1), 1.0, atol=1e-4)
    ):
        raise ValueError("BGE produced invalid augmentation embeddings.")
    return embeddings


def augmentation_digest(rows: list[dict[str, Any]]) -> str:
    digest = hashlib.sha256()
    for row in rows:
        digest.update(row["sentence"].encode("utf-8"))
        digest.update(b"\0")
        digest.update(str(row["label"]).encode("ascii"))
        digest.update(b"\n")
    return digest.hexdigest()


def save_candidate(artifact: dict[str, Any]) -> None:
    APP_MODEL_DIR.mkdir(parents=True, exist_ok=True)
    temporary_path = CANDIDATE_MODEL_PATH.with_suffix(".joblib.part")
    try:
        joblib.dump(artifact, temporary_path)
        os.replace(temporary_path, CANDIDATE_MODEL_PATH)
    finally:
        if temporary_path.exists():
            temporary_path.unlink()


def main() -> None:
    records = load_records()
    if len(records) != 5060:
        raise ValueError(f"Expected 5,060 base training rows; found {len(records)}.")
    augmentation_rows = load_augmentation_rows()

    base_embeddings, encoder_manifest = load_verified_embeddings(records)
    augmentation_embeddings = encode_augmentation_rows(augmentation_rows)
    embeddings = np.vstack((base_embeddings, augmentation_embeddings))
    labels = np.asarray(
        [row["true_label"] for row in records]
        + [row["label"] for row in augmentation_rows],
        dtype=int,
    )
    expected_training_rows = len(records) + len(augmentation_rows)
    if len(labels) != expected_training_rows or len(embeddings) != expected_training_rows:
        raise ValueError("Training labels and embedding rows are not aligned.")
    if set(np.unique(labels)) != set(LABELS):
        raise ValueError("The complete training corpus must contain both labels.")
    if not np.isfinite(embeddings).all() or not np.allclose(
        np.linalg.norm(embeddings, axis=1), 1.0, atol=1e-4
    ):
        raise ValueError("Cached BGE embeddings are not finite and L2-normalized.")

    classifier = make_classifier(APP_C)
    classifier.fit(embeddings, labels)
    if not np.array_equal(classifier.classes_, np.asarray(LABELS)):
        raise ValueError(
            f"Unexpected classifier classes: {classifier.classes_.tolist()}."
        )

    trained_at = datetime.now().astimezone().isoformat(timespec="seconds")
    augmentation_hash = augmentation_digest(augmentation_rows)
    training_digest = hashlib.sha256(
        (
            encoder_manifest["text_and_id_sha256"]
            + augmentation_hash
        ).encode("ascii")
    ).hexdigest()
    artifact = {
        "schema_version": 1,
        "classifier": classifier,
        "label_mapping": {
            1: "General Weather Concern",
            2: "Travel-Impact Warning",
        },
        "encoder_model": MODEL_ID,
        "encoder_revision": ENCODER_REVISION,
        "raw_text_as_is": True,
        "instruction_prefix": None,
        "l2_normalized": True,
        "embedding_dimension": MODEL_DIMENSION,
        "C": APP_C,
        "class_weight": "balanced",
        "solver": "liblinear",
        "max_iter": 2000,
        "random_state": MODEL_SEED,
        "threshold": 0.5,
        "uncertainty_band": UNCERTAINTY_BAND,
        "base_corpus_row_count": len(records),
        "augmentation_row_count": len(augmentation_rows),
        "augmentation_file": AUGMENTATION_PATH.name,
        "augmentation_sha256": augmentation_hash,
        "training_row_count": expected_training_rows,
        "training_data_sha256": training_digest,
        "date_trained": trained_at,
    }
    save_candidate(artifact)
    print(
        f"Trained on {expected_training_rows} rows "
        f"({len(records)} base + {len(augmentation_rows)} augmentation) "
        f"with C={APP_C}."
    )
    print(f"Encoder: {MODEL_ID} at {ENCODER_REVISION}")
    print(f"Training date: {trained_at}")
    print(f"Candidate model: {CANDIDATE_MODEL_PATH}")


if __name__ == "__main__":
    main()
