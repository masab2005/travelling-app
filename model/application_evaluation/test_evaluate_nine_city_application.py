import unittest

from evaluate_nine_city_application import (
    build_pair_results,
    link_segment_to_cities,
    summarize_pairs,
)


class NineCityApplicationEvaluationTests(unittest.TestCase):
    def test_region_match_expands_to_implied_cities(self) -> None:
        cities, direct, implied = link_segment_to_cities(
            "Heavy rain is expected across Gilgit-Baltistan."
        )
        self.assertEqual(cities, {"Hunza", "Skardu", "Gilgit"})
        self.assertEqual(direct, set())
        self.assertEqual(implied, cities)

    def test_pseudo_only_class_two_pair_is_excluded_from_all_nine_eligibility(
        self,
    ) -> None:
        documents = ["advisory.pdf"]
        segments = [
            {
                "primary_document": "advisory.pdf",
                "true_label": 2,
                "label_source": "model_pseudo_label",
                "predicted_label": 2,
                "linked_cities": {"Hunza"},
                "direct_cities": {"Hunza"},
                "implied_cities": set(),
            }
        ]

        pairs = build_pair_results(documents, segments)
        overall, by_city, eligible_documents, all_nine_correct = summarize_pairs(
            pairs
        )

        hunza = next(row for row in pairs if row["city"] == "Hunza")
        self.assertFalse(hunza["scored"])
        self.assertEqual(hunza["exclusion_reason"], "pseudo_label_only_class_2_evidence")
        self.assertEqual(overall["excluded_pairs"], 1)
        self.assertEqual(by_city["Hunza"]["excluded_pairs"], 1)
        self.assertEqual(eligible_documents, 0)
        self.assertEqual(all_nine_correct, 0)

    def test_human_class_two_evidence_keeps_pair_scorable(self) -> None:
        documents = ["advisory.pdf"]
        segments = [
            {
                "primary_document": "advisory.pdf",
                "true_label": 2,
                "label_source": "human",
                "predicted_label": 1,
                "linked_cities": {"Hunza"},
                "direct_cities": {"Hunza"},
                "implied_cities": set(),
            },
            {
                "primary_document": "advisory.pdf",
                "true_label": 2,
                "label_source": "model_pseudo_label",
                "predicted_label": 2,
                "linked_cities": {"Hunza"},
                "direct_cities": {"Hunza"},
                "implied_cities": set(),
            },
        ]

        pairs = build_pair_results(documents, segments)
        hunza = next(row for row in pairs if row["city"] == "Hunza")

        self.assertTrue(hunza["scored"])
        self.assertEqual(hunza["truth"], "WARNING")
        self.assertEqual(hunza["system_answer"], "WARNING")
        self.assertEqual(hunza["outcome"], "correct_warning")


if __name__ == "__main__":
    unittest.main()
