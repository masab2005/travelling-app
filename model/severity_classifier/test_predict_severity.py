import unittest
from unittest.mock import patch

import numpy as np

import predict_severity


class FakeEncoder:
    def __init__(self) -> None:
        self.encoded_texts: list[list[str]] = []

    def encode(self, texts: list[str], **kwargs: object) -> np.ndarray:
        self.encoded_texts.append(list(texts))
        dimension = predict_severity.ARTIFACT["embedding_dimension"]
        return np.zeros((len(texts), dimension), dtype=np.float32)


class PredictSeverityTests(unittest.TestCase):
    def test_explicit_all_clear_phrase_is_rule_screened(self) -> None:
        text = "There is no risk of flooding in the district."

        with patch.object(
            predict_severity,
            "_load_model",
            side_effect=AssertionError("Clearance text must bypass BGE."),
        ):
            result = predict_severity.predict([text])[0]

        self.assertEqual(result["label"], 1)
        self.assertEqual(result["class2_probability"], 0.0)
        self.assertTrue(result["rule_screened"])
        self.assertEqual(result["matched_pattern"], "no risk of")

    def test_prohibition_with_negation_reaches_model_unscreened(self) -> None:
        text = "No vehicular movement is allowed on the bridge due to flooding."
        encoder = FakeEncoder()

        with patch.object(predict_severity, "_load_model", return_value=encoder):
            result = predict_severity.predict([text])[0]

        self.assertEqual(encoder.encoded_texts, [[text]])
        self.assertFalse(result["rule_screened"])
        self.assertIsNone(result["matched_pattern"])

    def test_every_fixed_clearance_phrase_is_detected(self) -> None:
        for pattern in predict_severity.ALL_CLEAR_PATTERNS:
            with self.subTest(pattern=pattern):
                self.assertEqual(
                    predict_severity._find_all_clear_pattern(
                        f"Advisory: {pattern.upper()} conditions."
                    ),
                    pattern,
                )


if __name__ == "__main__":
    unittest.main()
