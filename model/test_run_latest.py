import json
import tempfile
import unittest
from pathlib import Path

from run_latest import write_latest_predictions


class WriteLatestPredictionsTests(unittest.TestCase):
    def test_screened_prediction_metadata_is_written_to_json(self) -> None:
        extracted = {
            "pdf_report": {"pdf_filename": "test.pdf"},
            "segments": [
                {"segment_id": "clearance", "segment_text": "No risk."},
                {"segment_id": "warning", "segment_text": "Road closed."},
            ],
        }
        predictions = [
            {
                "label": 1,
                "class2_probability": 0.0,
                "uncertain": False,
                "rule_screened": True,
                "matched_pattern": "no risk of",
            },
            {
                "label": 2,
                "class2_probability": 0.9,
                "uncertain": False,
                "rule_screened": False,
                "matched_pattern": None,
            },
        ]

        with tempfile.TemporaryDirectory() as directory:
            output_path = Path(directory) / "latest_predictions.json"
            write_latest_predictions(output_path, extracted, predictions)
            output = json.loads(output_path.read_text(encoding="utf-8"))

        self.assertEqual(
            set(output),
            {"pdf_report", "model", "segments"},
        )
        screened, model_scored = output["segments"]
        self.assertIs(screened["rule_screened"], True)
        self.assertEqual(screened["matched_pattern"], "no risk of")
        self.assertNotIn("rule_screened", model_scored)
        self.assertNotIn("matched_pattern", model_scored)


if __name__ == "__main__":
    unittest.main()
