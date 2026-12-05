"""Predict severity using the frozen BGE encoder and app classifier."""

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

ENCODER_REVISION = ARTIFACT["encoder_revision"]
ENCODER_SNAPSHOT = Path(
    snapshot_download(
        repo_id=ARTIFACT["encoder_model"],
        revision=ENCODER_REVISION,
    )
)
if ENCODER_SNAPSHOT.name != ENCODER_REVISION:
    raise RuntimeError(
        f"Expected BGE revision {ENCODER_REVISION}, "
        f"resolved {ENCODER_SNAPSHOT.name}."
    )

torch.set_num_threads(min(8, torch.get_num_threads()))
MODEL = SentenceTransformer(str(ENCODER_SNAPSHOT), device="cpu")
MODEL.eval()
if MODEL.get_embedding_dimension() != ARTIFACT["embedding_dimension"]:
    raise ValueError("The loaded BGE encoder has an unexpected embedding dimension.")


class Prediction(TypedDict):
    label: int
    class2_probability: float
    uncertain: bool


def predict(list_of_texts: list[str]) -> list[Prediction]:
    if not list_of_texts:
        return []
    if any(not isinstance(text, str) or not text.strip() for text in list_of_texts):
        raise ValueError("Every segment must contain non-empty text.")

    with torch.inference_mode():
        embeddings = MODEL.encode(
            list_of_texts,
            batch_size=32,
            show_progress_bar=False,
            convert_to_numpy=True,
            normalize_embeddings=True,
        )
    embeddings = np.asarray(embeddings, dtype=np.float32)
    if (
        embeddings.shape != (len(list_of_texts), ARTIFACT["embedding_dimension"])
        or not np.isfinite(embeddings).all()
    ):
        raise ValueError("BGE produced invalid app prediction embeddings.")

    classifier = ARTIFACT["classifier"]
    class_2_index = list(classifier.classes_).index(2)
    probabilities = classifier.predict_proba(embeddings)
    labels = classifier.predict(embeddings)
    threshold = ARTIFACT["threshold"]
    uncertainty_band = ARTIFACT["uncertainty_band"]
    return [
        {
            "label": int(labels[index]),
            "class2_probability": float(probabilities[index, class_2_index]),
            "uncertain": (
                abs(float(probabilities[index, class_2_index]) - threshold)
                <= uncertainty_band
            ),
        }
        for index in range(len(list_of_texts))
    ]
