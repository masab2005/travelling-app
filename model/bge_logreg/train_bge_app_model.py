"""Train the frozen BGE + logistic-regression model used by the app."""

from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from train_bge_logreg import (
    EMBEDDING_CACHE_PATH,
    EMBEDDING_MANIFEST_PATH,
    LABELS,
    MODEL_DIMENSION,
    MODEL_ID,
    MODEL_SEED,
    corpus_digest,
    load_records,
    load_valid_embedding_cache,
    make_classifier,
)


MODEL_ROOT = Path(__file__).resolve().parents[1]
APP_MODEL_DIR = MODEL_ROOT / "severity_classifier"
CANDIDATE_MODEL_PATH = APP_MODEL_DIR / "bge_severity_model.candidate.joblib"
ENCODER_REVISION = "a5beb1e3e68b9ab74eb54cfd186867f64f240e1a"
APP_C = 10.0
UNCERTAINTY_BAND = 0.15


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
        raise ValueError(f"Expected 5,060 training rows; found {len(records)}.")

    embeddings, encoder_manifest = load_verified_embeddings(records)
    labels = np.asarray([row["true_label"] for row in records], dtype=int)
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
        "training_row_count": len(records),
        "training_text_and_id_sha256": encoder_manifest["text_and_id_sha256"],
        "date_trained": trained_at,
    }
    save_candidate(artifact)
    print(f"Trained on {len(records)} rows with C={APP_C}.")
    print(f"Encoder: {MODEL_ID} at {ENCODER_REVISION}")
    print(f"Training date: {trained_at}")
    print(f"Candidate model: {CANDIDATE_MODEL_PATH}")


if __name__ == "__main__":
    main()
