import json
import sys
import warnings
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.exceptions import ConvergenceWarning


MODEL_ROOT = Path(__file__).resolve().parents[2]
if str(MODEL_ROOT) not in sys.path:
    sys.path.insert(0, str(MODEL_ROOT))

from loso_common import (
    AUTHORITIES,
    BOOTSTRAP_SEEDS,
    fold_metrics,
    fold_rows,
    load_loso_data,
    make_prediction_rows,
    prepare_validation,
    save_fold_predictions,
    write_loso_summary,
)
from tfidf_logreg.train_tfidf_logreg import (
    BOOTSTRAP_REPLICATES,
    BOOTSTRAP_SEED_BASE,
    C_VALUES,
    CHAR_NGRAM_RANGES,
    MODEL_SEED,
    RANDOM_SEED,
    VALIDATION_GROUP_FRACTION,
    VALIDATION_SEED_ATTEMPTS,
    VALIDATION_SEED_BASE,
    WORD_NGRAM_RANGES,
    make_classifier,
    make_vectorizer,
    metric_values,
)


OUTPUT_DIR = Path(__file__).resolve().parent


def tune_parameters(
    training_rows: list[dict[str, Any]],
    test_rows: list[dict[str, Any]],
    authority: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    (
        tuning_training_rows,
        _,
        validation_metric_rows,
        validation_info,
    ) = prepare_validation(training_rows, test_rows, f"LOSO {authority}")

    training_labels = np.asarray(
        [row["true_label"] for row in tuning_training_rows], dtype=int
    )
    validation_labels = np.asarray(
        [row["true_label"] for row in validation_metric_rows], dtype=int
    )
    best_parameters: dict[str, Any] | None = None
    best_score: tuple[float, float] | None = None
    candidates: list[dict[str, Any]] = []

    for word_range in WORD_NGRAM_RANGES:
        for char_range in CHAR_NGRAM_RANGES:
            vectorizer = make_vectorizer(word_range, char_range)
            train_features = vectorizer.fit_transform(
                [row["segment_text"] for row in tuning_training_rows]
            )
            validation_features = vectorizer.transform(
                [row["segment_text"] for row in validation_metric_rows]
            )
            for c_value in C_VALUES:
                classifier = make_classifier(c_value)
                with warnings.catch_warnings():
                    warnings.simplefilter("error", ConvergenceWarning)
                    classifier.fit(train_features, training_labels)
                predictions = classifier.predict(validation_features)
                metrics = metric_values(validation_labels, predictions)
                score = (metrics["class_2_recall"], metrics["macro_f1"])
                parameters = {
                    "C": c_value,
                    "word_ngram_range": list(word_range),
                    "character_ngram_range": list(char_range),
                }
                candidates.append(
                    {
                        "parameters": parameters,
                        "validation_class_2_recall": metrics["class_2_recall"],
                        "validation_macro_f1": metrics["macro_f1"],
                    }
                )
                if best_score is None or score > best_score:
                    best_parameters = parameters
                    best_score = score

    if best_parameters is None or best_score is None:
        raise RuntimeError(f"No TF-IDF candidates evaluated for {authority}.")
    validation_info.update(
        {
            "validation_objective": "class_2_recall_then_macro_f1",
            "selected_validation_class_2_recall": best_score[0],
            "selected_validation_macro_f1": best_score[1],
            "candidates": candidates,
        }
    )
    return best_parameters, validation_info


def run_fold(
    records: list[dict[str, Any]],
    authority: str,
) -> dict[str, Any]:
    training_rows, test_rows = fold_rows(records, authority)
    print(f"[TF-IDF LOSO {authority}] Tuning feature ranges and C...")
    parameters, validation_info = tune_parameters(
        training_rows, test_rows, authority
    )

    vectorizer = make_vectorizer(
        tuple(parameters["word_ngram_range"]),
        tuple(parameters["character_ngram_range"]),
    )
    train_features = vectorizer.fit_transform(
        [row["segment_text"] for row in training_rows]
    )
    test_features = vectorizer.transform(
        [row["segment_text"] for row in test_rows]
    )
    classifier = make_classifier(parameters["C"])
    with warnings.catch_warnings():
        warnings.simplefilter("error", ConvergenceWarning)
        classifier.fit(
            train_features,
            np.asarray([row["true_label"] for row in training_rows], dtype=int),
        )

    predictions = classifier.predict(test_features)
    probabilities = classifier.predict_proba(test_features)
    prediction_rows = make_prediction_rows(
        authority,
        test_rows,
        predictions,
        probabilities,
        list(classifier.classes_),
    )
    prediction_file = save_fold_predictions(
        OUTPUT_DIR, authority, prediction_rows
    )
    result, summary = fold_metrics(
        authority, training_rows, test_rows, prediction_rows
    )
    result.update(
        {
            "selected_parameters": parameters,
            "validation": validation_info,
            "predictions_file": prediction_file,
            "summary": summary,
        }
    )
    print(
        f"[TF-IDF LOSO {authority}] test rows={len(test_rows)}, "
        f"human rows={summary['human_test_rows']}, "
        f"Class 2 recall="
        f"{result['metrics_on_human_test_rows_only']['class_2_recall']['estimate']:.3f}"
    )
    return result


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    records, data_validation = load_loso_data()
    print(
        f"Validated {len(records)} frozen rows; all four LOSO fold sizes match."
    )
    fold_results: dict[str, dict[str, Any]] = {}
    for authority in AUTHORITIES:
        fold_results[authority] = run_fold(records, authority)

    output = {
        "experiment": "tfidf_word_char_logistic_regression_loso",
        "corpus_file": "fyp_labelling_v1.csv",
        "frozen_splits_file": "fyp_splits_frozen.csv",
        "fold_definition": (
            "Test rows have loso_held_out equal to the authority; all remaining "
            "rows are training rows."
        ),
        "metric_test_filter": "label_source != model_pseudo_label",
        "training_rows": "all fold training rows, including pseudo-labelled rows",
        "feature_configuration": {
            "word_ngram_ranges": [list(value) for value in WORD_NGRAM_RANGES],
            "character_analyzer": "char_wb",
            "character_ngram_ranges": [
                list(value) for value in CHAR_NGRAM_RANGES
            ],
            "C_values": list(C_VALUES),
        },
        "reproducibility": {
            "random_seed": RANDOM_SEED,
            "validation_seed_base": VALIDATION_SEED_BASE,
            "validation_seed_attempts": VALIDATION_SEED_ATTEMPTS,
            "validation_group_fraction": VALIDATION_GROUP_FRACTION,
            "model_seed": MODEL_SEED,
            "bootstrap_seed_base": BOOTSTRAP_SEED_BASE,
            "bootstrap_replicates": BOOTSTRAP_REPLICATES,
            "bootstrap_seed_by_fold": BOOTSTRAP_SEEDS,
        },
        "data_validation": data_validation,
        "fold_results": fold_results,
    }
    metrics_path = OUTPUT_DIR / "metrics_loso.json"
    metrics_path.write_text(
        json.dumps(output, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    write_loso_summary(
        OUTPUT_DIR / "summary_loso.md",
        "TF-IDF + Logistic Regression",
        "Word and char_wb TF-IDF ranges and logistic-regression C were tuned per fold.",
        fold_results,
    )
    print(f"Metrics: {metrics_path}")
    print(f"Summary: {OUTPUT_DIR / 'summary_loso.md'}")


if __name__ == "__main__":
    main()
