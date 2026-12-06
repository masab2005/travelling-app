import unittest
from datetime import date
import threading
import urllib.error
import urllib.request
import json
import tempfile
from pathlib import Path
from unittest import mock

import server
from server import (
    DESTINATION_IDS,
    build_demo_trips_response,
    build_status_response,
    list_saved_trips,
    parse_requested_date,
    save_trip_plan,
)


def segment(
    *,
    destination="Hunza",
    hazard_date_range="2022-07-20 to 2022-07-26",
    label=1,
    probability=0.1,
    uncertain=False,
    text="Rain is expected in Hunza.",
):
    return {
        "segment_id": "sample_01",
        "direct_locations": destination,
        "implied_locations": "",
        "hazard_date_range": hazard_date_range,
        "predicted_label": label,
        "class2_probability": probability,
        "uncertain": uncertain,
        "segment_text": text,
    }


class StatusMappingTests(unittest.TestCase):
    def test_no_matching_segment_is_safe_after_a_successful_processing_run(self):
        response = build_status_response(
            {}, [], date(2022, 7, 22), mode="demo_replay"
        )
        self.assertEqual(set(response["destinations"]), set(DESTINATION_IDS))
        for result in response["destinations"].values():
            self.assertEqual(result["status"], "safe")
            self.assertIn("No class-1 or class-2 segment", result["reason"])

    def test_class_one_is_caution(self):
        response = build_status_response(
            {},
            [segment()],
            date(2022, 7, 22),
            mode="demo_replay",
        )
        hunza = response["destinations"]["hunza"]
        self.assertEqual(hunza["status"], "caution")
        self.assertEqual(response["destinations"]["skardu"]["status"], "safe")

    def test_class_two_landslide_is_alert(self):
        response = build_status_response(
            {},
            [
                segment(
                    label=2,
                    probability=0.975,
                    text="Rainfall may trigger landslides in Hunza.",
                )
            ],
            date(2022, 7, 22),
            mode="demo_replay",
        )
        result = response["destinations"]["hunza"]
        self.assertEqual(result["status"], "alert")
        self.assertIn("landslides", result["evidence"][0]["text"])

    def test_uncertain_flag_does_not_change_the_three_statuses(self):
        response = build_status_response(
            {},
            [segment(label=2, probability=0.51, uncertain=True)],
            date(2022, 7, 22),
            mode="demo_replay",
        )
        result = response["destinations"]["hunza"]
        self.assertEqual(result["status"], "alert")
        self.assertTrue(result["evidence"][0]["uncertain"])

    def test_segment_does_not_apply_outside_its_date_range_and_defaults_safe(self):
        response = build_status_response(
            {},
            [segment()],
            date(2022, 7, 27),
            mode="demo_replay",
        )
        self.assertEqual(response["destinations"]["hunza"]["status"], "safe")

    def test_invalid_dates_are_rejected(self):
        with self.assertRaises(ValueError):
            parse_requested_date("2022-02-30")
        with self.assertRaises(ValueError):
            parse_requested_date("22 July 2022")

    def test_demo_response_is_never_marked_live(self):
        response = build_status_response(
            {},
            [],
            date(2022, 7, 22),
            mode="demo_replay",
        )
        self.assertEqual(response["source"]["mode"], "demo_replay")
        self.assertEqual(response["source"]["banner"], "DEMO REPLAY - NOT LIVE")

    def test_demo_trips_are_seeded_but_statuses_use_processed_pdf_segments(self):
        def fake_process(filename):
            if filename == "3iyC2tAw2TEctS2IMPJw.pdf":
                return (
                    {
                        "pdf_filename": filename,
                        "advisory_issue_date": "19 July 2022",
                        "hazard_date_range": "2022-07-20 to 2022-07-26",
                    },
                    [
                        segment(
                            destination="Hunza, Skardu",
                            label=2,
                            probability=0.975,
                            text="Rainfall may trigger landslides in Hunza and Skardu.",
                        ),
                        segment(
                            destination="Swat, Chitral",
                            label=1,
                            text="Rain is expected in Swat and Chitral.",
                        ),
                    ],
                )
            return (
                {"pdf_filename": filename, "advisory_issue_date": "24 November 2026"},
                [],
            )

        with mock.patch("server.process_saved_pdf", side_effect=fake_process):
            response = build_demo_trips_response()

        self.assertEqual(response["source"]["mode"], "demo_replay")
        self.assertIn("NOT LIVE", response["source"]["banner"])
        self.assertEqual(len(response["trips"]), 2)
        statuses = {trip["trip_id"]: trip["status"] for trip in response["trips"]}
        self.assertEqual(statuses["demo-trip-hunza-skardu"], "alert")
        self.assertEqual(statuses["demo-trip-swat-chitral"], "caution")
        self.assertEqual(
            {trip["trip_id"] for trip in response["trips"]},
            {"demo-trip-hunza-skardu", "demo-trip-swat-chitral"},
        )
        hunza_trip = next(
            trip for trip in response["trips"]
            if trip["trip_id"] == "demo-trip-hunza-skardu"
        )
        self.assertEqual(
            set(hunza_trip["available_destination_statuses"]),
            set(DESTINATION_IDS),
        )
        self.assertEqual(
            hunza_trip["available_destination_statuses"]["naran"]["status"],
            "safe",
        )
        self.assertEqual(
            hunza_trip["advisory_hazard_date_range"],
            "2022-07-20 to 2022-07-26",
        )


class JsonTripStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_path = server.DEMO_TRIPS_FILE
        server.DEMO_TRIPS_FILE = Path(self.temp_dir.name) / "trips.json"
        server.DEMO_TRIPS_FILE.write_text(
            json.dumps({
                "demo_only": True,
                "trips": [{
                    "trip_id": "demo-trip",
                    "owner_id": "demo",
                    "traveler_id": "demo",
                    "trip_name": "Hunza trip",
                    "start_date": "2022-07-22",
                    "end_date": "2022-07-24",
                    "destination_ids": ["hunza"],
                    "pdf_filename": "saved.pdf",
                    "created_at": "2022-07-19T00:00:00+00:00",
                    "hotel_band": "mid",
                    "answers": {
                        "city": "Islamabad",
                        "startDate": "2022-07-22",
                        "endDate": "2022-07-24",
                        "places": ["hunza"],
                        "interests": ["nature"],
                        "budgetPkr": 60000,
                        "travelers": 2,
                        "priority": "interests",
                    },
                }],
            }),
            encoding="utf-8",
        )

    def tearDown(self):
        server.DEMO_TRIPS_FILE = self.original_path
        self.temp_dir.cleanup()

    def test_create_and_update_trip_persist_to_json_for_owner(self):
        body = {
            "ownerId": "demo",
            "hotelBand": "budget",
            "answers": {
                "city": "Islamabad",
                "startDate": "2026-12-12",
                "endDate": "2026-12-16",
                "places": ["swat", "chitral"],
                "interests": ["nature"],
                "budgetPkr": 60000,
                "travelers": 2,
                "priority": "cheap",
            },
        }
        created = save_trip_plan(body)
        self.assertEqual(created["ownerId"], "demo")
        self.assertEqual(len(list_saved_trips("demo")), 2)
        self.assertEqual(list_saved_trips("other"), [])

        updated = save_trip_plan(
            {
                **body,
                "hotelBand": "luxury",
                "answers": {**body["answers"], "places": ["naran"]},
            },
            "demo-trip",
        )
        self.assertEqual(updated["id"], "demo-trip")
        self.assertEqual(updated["hotelBand"], "luxury")
        self.assertEqual(updated["answers"]["places"], ["naran"])
        stored = json.loads(server.DEMO_TRIPS_FILE.read_text(encoding="utf-8"))
        changed_trip = next(
            trip for trip in stored["trips"] if trip["trip_id"] == "demo-trip"
        )
        self.assertEqual(changed_trip["destination_ids"], ["naran"])
        self.assertEqual(changed_trip["start_date"], "2026-12-12")

    def test_update_rejects_another_users_trip_and_invalid_destinations(self):
        body = {
            "ownerId": "other",
            "hotelBand": "mid",
            "answers": {
                "city": "Islamabad",
                "startDate": "2026-12-12",
                "endDate": "2026-12-16",
                "places": ["swat"],
                "interests": ["nature"],
                "budgetPkr": 60000,
                "travelers": 2,
                "priority": "cheap",
            },
        }
        with self.assertRaises(FileNotFoundError):
            save_trip_plan(body, "demo-trip")
        with self.assertRaises(ValueError):
            save_trip_plan(
                {**body, "answers": {**body["answers"], "places": ["unknown"]}}
            )
        self.assertEqual(len(list_saved_trips("demo")), 1)

    def test_http_trip_routes_read_create_and_update_json_records(self):
        http_server = server.ThreadingHTTPServer(
            ("127.0.0.1", 0), server.AdvisoryRequestHandler
        )
        thread = threading.Thread(target=http_server.serve_forever)
        thread.start()
        base_url = f"http://127.0.0.1:{http_server.server_port}"
        body = {
            "ownerId": "demo",
            "hotelBand": "mid",
            "answers": {
                "city": "Islamabad",
                "startDate": "2026-12-12",
                "endDate": "2026-12-16",
                "places": ["swat"],
                "interests": ["nature"],
                "budgetPkr": 60000,
                "travelers": 2,
                "priority": "interests",
            },
        }
        try:
            with urllib.request.urlopen(
                f"{base_url}/api/v1/trips?owner_id=demo"
            ) as response:
                self.assertEqual(response.status, 200)
                self.assertEqual(len(json.load(response)["trips"]), 1)

            create_request = urllib.request.Request(
                f"{base_url}/api/v1/trips",
                data=json.dumps(body).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(create_request) as response:
                self.assertEqual(response.status, 201)
                created_trip = json.load(response)["trip"]
            self.assertEqual(created_trip["answers"]["places"], ["swat"])

            update_request = urllib.request.Request(
                f"{base_url}/api/v1/trips/demo-trip",
                data=json.dumps({
                    **body,
                    "hotelBand": "budget",
                    "answers": {**body["answers"], "places": ["naran"]},
                }).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="PUT",
            )
            with urllib.request.urlopen(update_request) as response:
                self.assertEqual(response.status, 200)
                updated_trip = json.load(response)["trip"]
            self.assertEqual(updated_trip["id"], "demo-trip")
            self.assertEqual(updated_trip["answers"]["places"], ["naran"])
        finally:
            http_server.shutdown()
            thread.join()
            http_server.server_close()

    def test_status_is_unavailable_until_live_refresh_succeeds(self):
        previous_snapshot = server._LIVE_SNAPSHOT
        server._LIVE_SNAPSHOT = None
        http_server = server.ThreadingHTTPServer(
            ("127.0.0.1", 0), server.AdvisoryRequestHandler
        )
        thread = threading.Thread(target=http_server.serve_forever)
        try:
            thread.start()
            with self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(
                    f"http://127.0.0.1:{http_server.server_port}"
                    "/api/v1/status?date=2022-07-22"
                )
            self.assertEqual(error.exception.code, 503)
        finally:
            http_server.shutdown()
            thread.join()
            http_server.server_close()
            server._LIVE_SNAPSHOT = previous_snapshot


if __name__ == "__main__":
    unittest.main()
