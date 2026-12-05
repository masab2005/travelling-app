"""Evaluate saved BGE document predictions at the document-city level."""

from __future__ import annotations

import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


MODEL_DIR = Path(__file__).resolve().parents[1]
if str(MODEL_DIR) not in sys.path:
    sys.path.insert(0, str(MODEL_DIR))

from extract_segments import DIRECT_PATTERNS, REGION_PATTERNS


CORPUS_PATH = MODEL_DIR / "fyp_labelling_v1.csv"
SPLITS_PATH = MODEL_DIR / "fyp_splits_frozen.csv"
PREDICTIONS_PATH = MODEL_DIR / "bge_logreg" / "predictions_document.csv"
OUTPUT_DIR = Path(__file__).resolve().parent
PAIR_RESULTS_PATH = OUTPUT_DIR / "pair_results.csv"
SUMMARY_PATH = OUTPUT_DIR / "summary.md"
PSEUDO_LABEL_SOURCE = "model_pseudo_label"
LABELS = {1, 2}
CITIES = (
    "Hunza",
    "Skardu",
    "Gilgit",
    "Naran",
    "Swat",
    "Murree/Galliyat",
    "Chitral",
    "Dir",
    "Neelum Valley",
)
PAIR_RESULT_COLUMNS = (
    "pair_id",
    "primary_document",
    "city",
    "linked_segment_count",
    "direct_linked_segment_count",
    "implied_linked_segment_count",
    "human_class_2_evidence_count",
    "pseudo_class_2_evidence_count",
    "predicted_class_2_segment_count",
    "truth",
    "system_answer",
    "scored",
    "exclusion_reason",
    "outcome",
    "correct",
)
OUTCOME_NAMES = (
    "correct_warning",
    "missed_warning",
    "false_alarm",
    "correct_quiet",
)


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as input_file:
        reader = csv.DictReader(input_file)
        if reader.fieldnames is None:
            raise ValueError(f"{path.name} has no header row.")
        return list(reader)


def require_columns(
    rows: list[dict[str, str]], required: set[str], path: Path
) -> None:
    if not rows:
        raise ValueError(f"{path.name} contains no data rows.")
    missing = required - set(rows[0])
    if missing:
        raise ValueError(f"{path.name} is missing columns: {sorted(missing)}")


def unique_index(
    rows: list[dict[str, str]], column: str, source: str
) -> dict[str, dict[str, str]]:
    indexed: dict[str, dict[str, str]] = {}
    for row in rows:
        value = row[column].strip()
        if not value:
            raise ValueError(f"{source} contains an empty {column}.")
        if value in indexed:
            raise ValueError(f"{source} contains duplicate {column}: {value}")
        indexed[value] = row
    return indexed


def link_segment_to_cities(text: str) -> tuple[set[str], set[str], set[str]]:
    direct_cities = {
        city for city, pattern in DIRECT_PATTERNS if pattern.search(text)
    }
    implied_cities: set[str] = set()
    for _region, pattern, covered_cities in REGION_PATTERNS:
        if pattern.search(text):
            implied_cities.update(
                city for city in covered_cities if city not in direct_cities
            )
    return direct_cities | implied_cities, direct_cities, implied_cities


def load_test_segments() -> tuple[list[str], list[dict[str, Any]]]:
    corpus = read_csv(CORPUS_PATH)
    split_rows = read_csv(SPLITS_PATH)
    prediction_rows = read_csv(PREDICTIONS_PATH)
    require_columns(
        corpus,
        {"canonical_segment_id", "segment_text", "final_label", "label_source"},
        CORPUS_PATH,
    )
    require_columns(
        split_rows,
        {
            "canonical_segment_id",
            "primary_document",
            "document_split",
            "label",
            "label_source",
        },
        SPLITS_PATH,
    )
    require_columns(
        prediction_rows,
        {
            "canonical_segment_id",
            "primary_document",
            "true_label",
            "predicted_label",
            "label_source",
        },
        PREDICTIONS_PATH,
    )

    corpus_by_id = unique_index(corpus, "canonical_segment_id", CORPUS_PATH.name)
    splits_by_id = unique_index(split_rows, "canonical_segment_id", SPLITS_PATH.name)
    predictions_by_id = unique_index(
        prediction_rows, "canonical_segment_id", PREDICTIONS_PATH.name
    )
    if set(corpus_by_id) != set(splits_by_id):
        raise ValueError("Corpus segment IDs do not match the frozen split manifest.")

    expected_test_ids = {
        segment_id
        for segment_id, split in splits_by_id.items()
        if split["document_split"].strip() == "test"
    }
    if set(predictions_by_id) != expected_test_ids:
        missing = expected_test_ids - set(predictions_by_id)
        extra = set(predictions_by_id) - expected_test_ids
        raise ValueError(
            "Saved BGE document predictions do not match frozen test IDs. "
            f"Missing: {len(missing)}; extra: {len(extra)}."
        )

    documents: set[str] = set()
    test_segments: list[dict[str, Any]] = []
    for segment_id in sorted(expected_test_ids):
        corpus_row = corpus_by_id[segment_id]
        split_row = splits_by_id[segment_id]
        prediction = predictions_by_id[segment_id]
        try:
            true_label = int(corpus_row["final_label"])
            split_label = int(split_row["label"])
            prediction_true_label = int(prediction["true_label"])
            predicted_label = int(prediction["predicted_label"])
        except ValueError as error:
            raise ValueError(f"Invalid label for segment {segment_id}.") from error

        if (
            true_label not in LABELS
            or true_label != split_label
            or true_label != prediction_true_label
            or predicted_label not in LABELS
        ):
            raise ValueError(f"Label mismatch for segment {segment_id}.")
        if (
            corpus_row["label_source"].strip() != split_row["label_source"].strip()
            or corpus_row["label_source"].strip()
            != prediction["label_source"].strip()
        ):
            raise ValueError(f"label_source mismatch for segment {segment_id}.")

        document = split_row["primary_document"].strip()
        if (
            not document
            or prediction["primary_document"].strip() != document
        ):
            raise ValueError(f"Document assignment mismatch for {segment_id}.")
        if not corpus_row["segment_text"].strip():
            raise ValueError(f"Empty segment text for {segment_id}.")

        documents.add(document)
        linked_cities, direct_cities, implied_cities = link_segment_to_cities(
            corpus_row["segment_text"]
        )
        test_segments.append(
            {
                "canonical_segment_id": segment_id,
                "primary_document": document,
                "segment_text": corpus_row["segment_text"],
                "true_label": true_label,
                "label_source": corpus_row["label_source"].strip(),
                "predicted_label": predicted_label,
                "linked_cities": linked_cities,
                "direct_cities": direct_cities,
                "implied_cities": implied_cities,
            }
        )

    return sorted(documents), test_segments


def build_pair_results(
    documents: list[str], test_segments: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    segments_by_pair: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for document in documents:
        for city in CITIES:
            segments_by_pair[(document, city)] = []
    for segment in test_segments:
        for city in segment["linked_cities"]:
            if city not in CITIES:
                raise ValueError(f"Gazetteer returned unexpected city {city!r}.")
            segments_by_pair[
                (segment["primary_document"], city)
            ].append(segment)

    pair_results: list[dict[str, Any]] = []
    for document in documents:
        for city in CITIES:
            linked_segments = segments_by_pair[(document, city)]
            human_class_2_count = sum(
                segment["true_label"] == 2
                and segment["label_source"] != PSEUDO_LABEL_SOURCE
                for segment in linked_segments
            )
            pseudo_class_2_count = sum(
                segment["true_label"] == 2
                and segment["label_source"] == PSEUDO_LABEL_SOURCE
                for segment in linked_segments
            )
            predicted_class_2_count = sum(
                segment["predicted_label"] == 2 for segment in linked_segments
            )

            truth = "WARNING" if human_class_2_count else "QUIET"
            system_answer = "WARNING" if predicted_class_2_count else "QUIET"
            excluded = human_class_2_count == 0 and pseudo_class_2_count > 0
            if excluded:
                outcome = "excluded"
                correct: bool | None = None
                exclusion_reason = "pseudo_label_only_class_2_evidence"
            else:
                correct = truth == system_answer
                exclusion_reason = ""
                if truth == "WARNING":
                    outcome = "correct_warning" if correct else "missed_warning"
                else:
                    outcome = "correct_quiet" if correct else "false_alarm"

            direct_count = sum(
                city in segment["direct_cities"] for segment in linked_segments
            )
            implied_count = sum(
                city in segment["implied_cities"] for segment in linked_segments
            )
            pair_results.append(
                {
                    "pair_id": f"{document}::{city}",
                    "primary_document": document,
                    "city": city,
                    "linked_segment_count": len(linked_segments),
                    "direct_linked_segment_count": direct_count,
                    "implied_linked_segment_count": implied_count,
                    "human_class_2_evidence_count": human_class_2_count,
                    "pseudo_class_2_evidence_count": pseudo_class_2_count,
                    "predicted_class_2_segment_count": predicted_class_2_count,
                    "truth": truth,
                    "system_answer": system_answer,
                    "scored": not excluded,
                    "exclusion_reason": exclusion_reason,
                    "outcome": outcome,
                    "correct": correct,
                }
            )
    return pair_results


def summarize_pairs(
    pair_results: list[dict[str, Any]],
) -> tuple[dict[str, int], dict[str, dict[str, int]], int, int]:
    def counts_for(rows: list[dict[str, Any]]) -> dict[str, int]:
        outcomes = Counter(
            row["outcome"] for row in rows if row["outcome"] != "excluded"
        )
        return {
            "scored_pairs": sum(outcomes.values()),
            "excluded_pairs": sum(row["outcome"] == "excluded" for row in rows),
            **{name: outcomes.get(name, 0) for name in OUTCOME_NAMES},
        }

    overall = counts_for(pair_results)
    by_city = {
        city: counts_for([row for row in pair_results if row["city"] == city])
        for city in CITIES
    }
    rows_by_document: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in pair_results:
        rows_by_document[row["primary_document"]].append(row)
    eligible_documents = sum(
        len(rows) == len(CITIES) and all(row["scored"] for row in rows)
        for rows in rows_by_document.values()
    )
    all_nine_correct = sum(
        len(rows) == len(CITIES)
        and all(row["scored"] and row["correct"] for row in rows)
        for rows in rows_by_document.values()
    )
    return overall, by_city, eligible_documents, all_nine_correct


def ratio(numerator: int, denominator: int) -> float | None:
    return numerator / denominator if denominator else None


def write_pair_results(path: Path, rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=PAIR_RESULT_COLUMNS)
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {
                    **row,
                    "scored": str(row["scored"]).lower(),
                    "correct": (
                        "" if row["correct"] is None else str(row["correct"]).lower()
                    ),
                }
            )


def write_summary(
    path: Path,
    documents: list[str],
    overall: dict[str, int],
    by_city: dict[str, dict[str, int]],
    eligible_documents: int,
    all_nine_correct: int,
) -> None:
    lines = [
        "# Nine-City Application Evaluation",
        "",
        f"- Frozen document-disjoint test documents: {len(documents)}.",
        f"- Document-city pairs: {len(documents) * len(CITIES)}.",
        f"- Pairs excluded for pseudo-label-only Class 2 evidence: "
        f"{overall['excluded_pairs']}.",
        "- Predictions are the saved BGE document-split predictions; no model was retrained or re-predicted.",
        "- Location linking reuses the direct and region-implied gazetteer patterns from `extract_segments.py`.",
        "- Overall metrics are micro-aggregated over scorable document-city pairs.",
        "",
        "| City | Scored pairs | Excluded pairs | Correct warnings | Missed warnings | False alarms | Correct quiets | Warning recall | False alarm rate |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]

    def append_metric_row(name: str, counts: dict[str, int]) -> None:
        warning_total = counts["correct_warning"] + counts["missed_warning"]
        quiet_total = counts["false_alarm"] + counts["correct_quiet"]
        recall = ratio(counts["correct_warning"], warning_total)
        false_alarm_rate = ratio(counts["false_alarm"], quiet_total)
        lines.append(
            "| {name} | {scored} | {excluded} | {cw} | {mw} | {fa} | {cq} "
            "| {recall} | {far} |".format(
                name=name,
                scored=counts["scored_pairs"],
                excluded=counts["excluded_pairs"],
                cw=counts["correct_warning"],
                mw=counts["missed_warning"],
                fa=counts["false_alarm"],
                cq=counts["correct_quiet"],
                recall="NA" if recall is None else f"{recall:.3f}",
                far="NA" if false_alarm_rate is None else f"{false_alarm_rate:.3f}",
            )
        )

    for city in CITIES:
        append_metric_row(city, by_city[city])
    append_metric_row("Overall", overall)
    lines.extend(
        [
            "",
            f"- Documents eligible for the strict all-nine calculation "
            f"(all nine pairs scorable): {eligible_documents}.",
            f"- Documents with all nine pairs scorable and correct: "
            f"{all_nine_correct}.",
            "- Truth is WARNING when at least one linked human-labelled segment has Class 2; otherwise it is QUIET. A pair with pseudo-labelled Class 2 evidence but no human Class 2 evidence is excluded.",
            "- The system answers WARNING when any linked segment has a saved Class 2 prediction.",
            "",
        ]
    )
    path.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    documents, test_segments = load_test_segments()
    pair_results = build_pair_results(documents, test_segments)
    if len(pair_results) != len(documents) * len(CITIES):
        raise RuntimeError("The evaluation did not create exactly nine pairs per document.")
    overall, by_city, eligible_documents, all_nine_correct = summarize_pairs(
        pair_results
    )

    write_pair_results(PAIR_RESULTS_PATH, pair_results)
    write_summary(
        SUMMARY_PATH,
        documents,
        overall,
        by_city,
        eligible_documents,
        all_nine_correct,
    )
    print(f"Test documents: {len(documents)}")
    print(f"Document-city pairs: {len(pair_results)}")
    print(f"Scored pairs: {overall['scored_pairs']}")
    print(f"Excluded pairs: {overall['excluded_pairs']}")
    print(f"Eligible all-nine documents: {eligible_documents}")
    print(f"All-nine-correct documents: {all_nine_correct}")
    print(f"Pair results: {PAIR_RESULTS_PATH}")
    print(f"Summary: {SUMMARY_PATH}")


if __name__ == "__main__":
    main()
