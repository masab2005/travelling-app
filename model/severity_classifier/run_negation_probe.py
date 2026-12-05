"""Run the dated negation probe through the deployed severity predictor."""

from __future__ import annotations

import argparse
import csv
from pathlib import Path
from typing import Any

from predict_severity import predict


MODEL_DIR = Path(__file__).resolve().parents[1]
INPUT_PATH = MODEL_DIR / "negation_probe_2026-12-05.csv"
OUTPUT_PATH = Path(__file__).resolve().parent / "negation_probe_results.csv"
EXPECTED_ROWS = 40
EXPECTED_PAIRS = 20
OUTPUT_COLUMNS = (
    "pair_id",
    "sentence",
    "expected_label",
    "predicted_label",
    "class2_probability",
    "rule_screened",
    "matched_pattern",
    "correct",
)


def load_probe_rows(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8-sig", newline="") as input_file:
        reader = csv.DictReader(input_file)
        required_columns = {"pair_id", "sentence", "expected_label"}
        missing_columns = required_columns - set(reader.fieldnames or ())
        if missing_columns:
            raise ValueError(f"Probe CSV is missing columns: {sorted(missing_columns)}")
        rows = list(reader)

    if len(rows) != EXPECTED_ROWS:
        raise ValueError(f"Expected {EXPECTED_ROWS} probe rows, found {len(rows)}.")
    if any(not row["pair_id"].strip() or not row["sentence"].strip() for row in rows):
        raise ValueError("Every probe row must have a pair ID and sentence.")

    try:
        for row in rows:
            row["expected_label"] = int(row["expected_label"])
    except (TypeError, ValueError) as error:
        raise ValueError("Probe expected_label values must be integers.") from error

    if any(row["expected_label"] not in (1, 2) for row in rows):
        raise ValueError("Probe expected_label values must be 1 or 2.")

    labels_by_pair: dict[str, list[int]] = {}
    for row in rows:
        labels_by_pair.setdefault(row["pair_id"], []).append(row["expected_label"])
    if len(labels_by_pair) != EXPECTED_PAIRS:
        raise ValueError(
            f"Expected {EXPECTED_PAIRS} distinct pairs, found {len(labels_by_pair)}."
        )
    if any(sorted(labels) != [1, 2] for labels in labels_by_pair.values()):
        raise ValueError("Every pair must contain one Class 1 and one Class 2 row.")
    return rows


def build_results(
    rows: list[dict[str, Any]], predictions: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    if len(rows) != len(predictions):
        raise ValueError(
            f"Predictor returned {len(predictions)} results for {len(rows)} sentences."
        )

    results: list[dict[str, Any]] = []
    for row, prediction in zip(rows, predictions):
        predicted_label = int(prediction["label"])
        if predicted_label not in (1, 2):
            raise ValueError(f"Unexpected predicted label: {predicted_label}.")
        probability = float(prediction["class2_probability"])
        if not 0.0 <= probability <= 1.0:
            raise ValueError(f"Invalid Class 2 probability: {probability}.")
        results.append(
            {
                "pair_id": row["pair_id"],
                "sentence": row["sentence"],
                "expected_label": row["expected_label"],
                "predicted_label": predicted_label,
                "class2_probability": probability,
                "rule_screened": bool(prediction["rule_screened"]),
                "matched_pattern": prediction["matched_pattern"] or "",
                "correct": predicted_label == row["expected_label"],
            }
        )
    return results


def write_results(path: Path, rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=OUTPUT_COLUMNS)
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {
                    **row,
                    "class2_probability": f"{row['class2_probability']:.12g}",
                    "rule_screened": str(row["rule_screened"]).lower(),
                    "correct": str(row["correct"]).lower(),
                }
            )


def print_summary(rows: list[dict[str, Any]]) -> None:
    total_correct = sum(row["correct"] for row in rows)
    warning_rows = [row for row in rows if row["expected_label"] == 2]
    negated_rows = [row for row in rows if row["expected_label"] == 1]
    warning_correct = sum(row["correct"] for row in warning_rows)
    negated_correct = sum(row["correct"] for row in negated_rows)

    results_by_pair: dict[str, list[dict[str, Any]]] = {}
    for row in rows:
        results_by_pair.setdefault(row["pair_id"], []).append(row)
    passing_pairs = sum(
        all(row["correct"] for row in pair_rows)
        for pair_rows in results_by_pair.values()
    )

    def format_accuracy(correct: int, total: int) -> str:
        return f"{correct}/{total} ({correct / total:.1%})"

    print(f"Overall accuracy: {format_accuracy(total_correct, len(rows))}")
    print(
        "Warning sentence accuracy: "
        f"{format_accuracy(warning_correct, len(warning_rows))}"
    )
    print(
        "Negated sentence accuracy: "
        f"{format_accuracy(negated_correct, len(negated_rows))}"
    )
    print(f"Pair pass rate: {format_accuracy(passing_pairs, len(results_by_pair))}")


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=INPUT_PATH)
    parser.add_argument("--output", type=Path, default=OUTPUT_PATH)
    args = parser.parse_args(argv)

    rows = load_probe_rows(args.input)
    predictions = predict([row["sentence"] for row in rows])
    results = build_results(rows, predictions)
    write_results(args.output, results)
    print_summary(results)
    print(f"Results file: {args.output.resolve()}")


if __name__ == "__main__":
    main()
