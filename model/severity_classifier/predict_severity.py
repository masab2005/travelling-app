"""Predict severity using the frozen BGE encoder and app classifier."""

from __future__ import annotations

import re
from pathlib import Path
from typing import TypedDict

import joblib
import numpy as np
import torch
from huggingface_hub import snapshot_download
from sentence_transformers import SentenceTransformer


ROOT = Path(__file__).resolve().parent
ARTIFACT_PATH = ROOT / "severity_model.joblib"
ARTIFACT = joblib.load(ARTIFACT_PATH)
if ARTIFACT.get("schema_version") != 1:
    raise ValueError(f"Unsupported app model artifact: {ARTIFACT_PATH}")

ALL_CLEAR_PATTERNS = (
    "no risk of",
    "no threat of",
    "no danger of",
    "not expected",
    "unlikely",
    "has receded",
    "has subsided",
    "has been cleared",
    "has been reopened",
    "has been restored",
    "situation is normal",
    "back to normal",
)
COMPILED_ALL_CLEAR_PATTERNS = tuple(
    (
        pattern,
        re.compile(rf"(?<!\w){re.escape(pattern)}(?!\w)", re.IGNORECASE),
    )
    for pattern in ALL_CLEAR_PATTERNS
)
MODEL: SentenceTransformer | None = None


class Prediction(TypedDict):
    label: int
    class2_probability: float
    uncertain: bool
    rule_screened: bool
    matched_pattern: str | None


def _find_all_clear_pattern(text: str) -> str | None:
    normalized_text = " ".join(text.casefold().split())
    for pattern, compiled_pattern in COMPILED_ALL_CLEAR_PATTERNS:
        if compiled_pattern.search(normalized_text):
            return pattern
    return None


def _load_model() -> SentenceTransformer:
    global MODEL
    if MODEL is None:
        encoder_revision = ARTIFACT["encoder_revision"]
        encoder_snapshot = Path(
            snapshot_download(
                repo_id=ARTIFACT["encoder_model"],
                revision=encoder_revision,
            )
        )
        if encoder_snapshot.name != encoder_revision:
            raise RuntimeError(
                f"Expected BGE revision {encoder_revision}, "
                f"resolved {encoder_snapshot.name}."
            )

        torch.set_num_threads(min(8, torch.get_num_threads()))
        MODEL = SentenceTransformer(str(encoder_snapshot), device="cpu")
        MODEL.eval()
        if MODEL.get_embedding_dimension() != ARTIFACT["embedding_dimension"]:
            raise ValueError(
                "The loaded BGE encoder has an unexpected embedding dimension."
            )
    return MODEL


def _complete_results(results: list[Prediction | None]) -> list[Prediction]:
    completed_results: list[Prediction] = []
    for result in results:
        if result is None:
            raise RuntimeError("Prediction result was not populated.")
        completed_results.append(result)
    return completed_results


def predict(list_of_texts: list[str]) -> list[Prediction]:
    if not list_of_texts:
        return []
    if any(not isinstance(text, str) or not text.strip() for text in list_of_texts):
        raise ValueError("Every segment must contain non-empty text.")

    results: list[Prediction | None] = [None] * len(list_of_texts)
    model_indices: list[int] = []
    for index, text in enumerate(list_of_texts):
        matched_pattern = _find_all_clear_pattern(text)
        if matched_pattern is None:
            model_indices.append(index)
        else:
            results[index] = {
                "label": 1,
                "class2_probability": 0.0,
                "uncertain": False,
                "rule_screened": True,
                "matched_pattern": matched_pattern,
            }

    if not model_indices:
        return _complete_results(results)

    model_texts = [list_of_texts[index] for index in model_indices]
    model = _load_model()
    with torch.inference_mode():
        embeddings = model.encode(
            model_texts,
            batch_size=32,
            show_progress_bar=False,
            convert_to_numpy=True,
            normalize_embeddings=True,
        )
    embeddings = np.asarray(embeddings, dtype=np.float32)
    if (
        embeddings.shape != (len(model_indices), ARTIFACT["embedding_dimension"])
        or not np.isfinite(embeddings).all()
    ):
        raise ValueError("BGE produced invalid app prediction embeddings.")

    classifier = ARTIFACT["classifier"]
    class_2_index = list(classifier.classes_).index(2)
    probabilities = classifier.predict_proba(embeddings)
    labels = classifier.predict(embeddings)
    threshold = ARTIFACT["threshold"]
    uncertainty_band = ARTIFACT["uncertainty_band"]
    for model_row, result_index in enumerate(model_indices):
        probability = float(probabilities[model_row, class_2_index])
        results[result_index] = {
            "label": int(labels[model_row]),
            "class2_probability": probability,
            "uncertain": abs(probability - threshold) <= uncertainty_band,
            "rule_screened": False,
            "matched_pattern": None,
        }

    return _complete_results(results)
