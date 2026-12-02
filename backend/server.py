"""Small HTTP API for NDMA advisory extraction and severity predictions."""

from __future__ import annotations

import importlib
import json
import os
import re
import subprocess
import sys
import threading
import uuid
from datetime import date, datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT_DIR = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT_DIR / "model"
ADVISORY_DIR = MODEL_DIR / "AdvisoryPDFs"
LATEST_RESULTS = MODEL_DIR / "latest_predictions.json"
DEMO_TRIPS_FILE = Path(__file__).resolve().parent / "data" / "demo_trips.json"
DEFAULT_DEMO_PDF = "3iyC2tAw2TEctS2IMPJw.pdf"
MAX_REQUEST_BYTES = 16 * 1024

DESTINATION_ALIASES = {
    "hunza": ("Hunza",),
    "skardu": ("Skardu",),
    "gilgit": ("Gilgit",),
    "naran": ("Naran",),
    "swat": ("Swat",),
    "murree_galliyat": ("Murree/Galliyat", "Murree", "Galliyat", "Galiyat"),
    "chitral": ("Chitral",),
    "dir": ("Dir",),
    "neelum_valley": ("Neelum Valley", "Neelum"),
}
DESTINATION_IDS = tuple(DESTINATION_ALIASES)
STATUS_PRIORITY = {
    "safe": 0,
    "caution": 1,
    "alert": 2,
}

_LIVE_LOCK = threading.Lock()
_LIVE_SNAPSHOT: dict | None = None
_TRIPS_LOCK = threading.Lock()
_TRIPS_WRITE_LOCK = threading.Lock()

FRONTEND_DESTINATION_IDS = {
    "hunza": "hunza",
    "skardu": "skardu",
    "gilgit": "gilgit",
    "naran": "naran",
    "swat": "swat",
    "murree": "murree_galliyat",
    "chitral": "chitral",
    "dir": "dir",
    "neelum": "neelum_valley",
}
VALID_CITIES = {
    "Islamabad", "Lahore", "Karachi", "Peshawar", "Faisalabad",
    "Multan", "Hyderabad", "Quetta", "Sialkot", "Gujranwala",
}
VALID_INTERESTS = {
    "nature", "adventure", "culture", "relaxation", "food", "trekking",
}
VALID_PRIORITIES = {"cheap", "interests", "close"}
VALID_HOTEL_BANDS = {"budget", "mid", "luxury"}


def parse_requested_date(value: object) -> date:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("date must use YYYY-MM-DD format")
    try:
        return date.fromisoformat(value)
    except ValueError as error:
        raise ValueError("date must be a real calendar date") from error


def segment_covers_date(segment: dict, requested_date: date) -> bool:
    value = segment.get("hazard_date_range", "")
    if not isinstance(value, str):
        return False
    bounds = value.split(" to ")
    if len(bounds) not in (1, 2):
        return False
    try:
        start = date.fromisoformat(bounds[0])
        end = date.fromisoformat(bounds[-1])
    except ValueError:
        return False
    return start <= requested_date <= end


def destinations_for_segment(segment: dict) -> set[str]:
    location_text = " ".join(
        str(segment.get(field, ""))
        for field in ("direct_locations", "implied_locations")
    )
    found = set()
    for destination_id, aliases in DESTINATION_ALIASES.items():
        if any(
            re.search(
                rf"(?<!\w){re.escape(alias)}(?!\w)",
                location_text,
                re.IGNORECASE,
            )
            for alias in aliases
        ):
            found.add(destination_id)
    return found


def status_for_segment(segment: dict) -> tuple[str, str]:
    try:
        label = int(segment["predicted_label"])
        class2_probability = float(segment["class2_probability"])
        uncertain = bool(segment["uncertain"])
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError("segment is missing valid model prediction fields") from error
    if label not in (1, 2) or not 0 <= class2_probability <= 1:
        raise ValueError("segment contains an unsupported model prediction")

    if label == 2:
        reason = "The model classified this as class 2 (red alert)."
    else:
        reason = "The model classified this as class 1 (caution)."
    if uncertain:
        reason += f" The model flagged it as uncertain ({class2_probability:.1%} class-2 probability)."
    return ("alert" if label == 2 else "caution"), reason


def _evidence(segment: dict) -> dict:
    return {
        "segment_id": segment.get("segment_id"),
        "text": str(segment.get("segment_text", ""))[:600],
        "predicted_label": segment.get("predicted_label"),
        "class2_probability": segment.get("class2_probability"),
        "uncertain": segment.get("uncertain"),
        "hazard_date_range": segment.get("hazard_date_range"),
    }


def build_status_response(
    report: dict,
    segments: list[dict],
    requested_date: date,
    mode: str,
    refreshed_at: str | None = None,
) -> dict:
    destinations = {
        destination_id: {
            "status": "safe",
            "reason": "No class-1 or class-2 segment in the successfully processed advisory covers this destination and date.",
            "evidence": [],
        }
        for destination_id in DESTINATION_IDS
    }

    for segment in segments:
        if not segment_covers_date(segment, requested_date):
            continue
        segment_destinations = destinations_for_segment(segment)
        if not segment_destinations:
            continue
        status, reason = status_for_segment(segment)
        evidence = _evidence(segment)
        for destination_id in segment_destinations:
            current = destinations[destination_id]
            current_priority = STATUS_PRIORITY[current["status"]]
            candidate_priority = STATUS_PRIORITY[status]
            if candidate_priority > current_priority:
                destinations[destination_id] = {
                    "status": status,
                    "reason": reason,
                    "evidence": [evidence],
                }
            elif candidate_priority == current_priority:
                current["evidence"].append(evidence)

    is_demo = mode == "demo_replay"
    source = {
        "mode": mode,
        "banner": "DEMO REPLAY - NOT LIVE" if is_demo else "LIVE NDMA ADVISORY",
        "data_loaded": True,
        "pdf_filename": report.get("pdf_filename"),
        "advisory_issue_date": report.get("advisory_issue_date"),
        "hazard_date_range": report.get("hazard_date_range"),
        "last_refreshed_at": refreshed_at,
    }
    return {
        "date": requested_date.isoformat(),
        "source": source,
        "destinations": destinations,
    }


def _load_runtime():
    model_path = str(MODEL_DIR)
    if model_path not in sys.path:
        sys.path.insert(0, model_path)
    extractor = importlib.import_module("extract_segments")
    predictor = importlib.import_module("severity_classifier.predict_severity")
    return extractor, predictor


def _saved_pdf_path(filename: object) -> Path:
    if (
        not isinstance(filename, str)
        or not filename.lower().endswith(".pdf")
        or "/" in filename
        or "\\" in filename
        or filename in ("", ".", "..")
    ):
        raise ValueError("pdf_filename must be a saved PDF's filename only")
    pdf_path = (ADVISORY_DIR / filename).resolve()
    if pdf_path.parent != ADVISORY_DIR.resolve():
        raise ValueError("PDF must be inside model/AdvisoryPDFs")
    if not pdf_path.is_file():
        raise FileNotFoundError(f"Saved advisory PDF not found: {filename}")
    with pdf_path.open("rb") as pdf_file:
        signature = pdf_file.read(5)
    if not signature.startswith(b"%PDF-"):
        raise ValueError("Saved advisory is not a valid PDF")
    return pdf_path


def process_saved_pdf(filename: object) -> tuple[dict, list[dict]]:
    pdf_path = _saved_pdf_path(filename)
    extractor, predictor = _load_runtime()
    segments, report = extractor.process_single_pdf(str(pdf_path))
    if not segments:
        return report, []
    predictions = predictor.predict([segment["segment_text"] for segment in segments])
    if len(predictions) != len(segments):
        raise RuntimeError("The severity model returned an unexpected result count")
    for segment, prediction in zip(segments, predictions):
        segment.update(
            predicted_label=prediction["label"],
            class2_probability=prediction["class2_probability"],
            uncertain=prediction["uncertain"],
        )
    return report, segments


def load_demo_trip_fixtures() -> list[dict]:
    with _TRIPS_LOCK:
        try:
            with DEMO_TRIPS_FILE.open(encoding="utf-8") as fixture_file:
                data = json.load(fixture_file)
        except (OSError, json.JSONDecodeError) as error:
            raise RuntimeError(f"Could not read demo trip fixtures: {error}") from error
    trips = data.get("trips") if isinstance(data, dict) else None
    if not isinstance(trips, list):
        raise RuntimeError("Demo trip fixtures must contain a trips list")
    return trips


def _write_demo_trip_fixtures(trips: list[dict]) -> None:
    temporary_path = DEMO_TRIPS_FILE.with_suffix(".json.tmp")
    try:
        with _TRIPS_LOCK:
            with DEMO_TRIPS_FILE.open(encoding="utf-8") as fixture_file:
                data = json.load(fixture_file)
            data["trips"] = trips
            with temporary_path.open("w", encoding="utf-8") as fixture_file:
                json.dump(data, fixture_file, ensure_ascii=False, indent=2)
                fixture_file.write("\n")
            temporary_path.replace(DEMO_TRIPS_FILE)
    except (OSError, json.JSONDecodeError) as error:
        if temporary_path.exists():
            temporary_path.unlink()
        raise RuntimeError(f"Could not save demo trips: {error}") from error


def _validate_trip_plan(body: dict) -> tuple[str, dict, str, list[str]]:
    owner_id = body.get("ownerId")
    answers = body.get("answers")
    hotel_band = body.get("hotelBand")
    if not isinstance(owner_id, str) or not owner_id.strip() or len(owner_id) > 100:
        raise ValueError("ownerId must be a non-empty string")
    if not isinstance(answers, dict):
        raise ValueError("answers must be an object")
    if not isinstance(hotel_band, str) or hotel_band not in VALID_HOTEL_BANDS:
        raise ValueError("hotelBand must be budget, mid, or luxury")

    city = answers.get("city")
    start_date = answers.get("startDate")
    end_date = answers.get("endDate")
    places = answers.get("places")
    interests = answers.get("interests")
    budget = answers.get("budgetPkr")
    travelers = answers.get("travelers")
    priority = answers.get("priority")

    if not isinstance(city, str) or city not in VALID_CITIES:
        raise ValueError("answers.city is not supported")
    start = parse_requested_date(start_date)
    end = parse_requested_date(end_date)
    if end < start or (end - start).days > 60:
        raise ValueError("trip dates must be an ordered range no longer than 61 days")
    if (
        not isinstance(places, list)
        or not places
        or any(
            not isinstance(place, str)
            or place not in FRONTEND_DESTINATION_IDS
            for place in places
        )
        or len(set(places)) != len(places)
    ):
        raise ValueError("answers.places must contain unique supported destinations")
    if (
        not isinstance(interests, list)
        or not interests
        or any(
            not isinstance(interest, str) or interest not in VALID_INTERESTS
            for interest in interests
        )
        or len(set(interests)) != len(interests)
    ):
        raise ValueError("answers.interests must contain unique supported interests")
    if (
        isinstance(budget, bool)
        or not isinstance(budget, (int, float))
        or not 0 <= budget <= 500_000
    ):
        raise ValueError("answers.budgetPkr must be between 0 and 500000")
    if isinstance(travelers, bool) or not isinstance(travelers, int) or not 1 <= travelers <= 10:
        raise ValueError("answers.travelers must be an integer from 1 to 10")
    if not isinstance(priority, str) or priority not in VALID_PRIORITIES:
        raise ValueError("answers.priority is not supported")

    normalized_answers = {
        "city": city,
        "startDate": start.isoformat(),
        "endDate": end.isoformat(),
        "places": list(places),
        "interests": list(interests),
        "budgetPkr": budget,
        "travelers": travelers,
        "priority": priority,
    }
    destination_ids = [FRONTEND_DESTINATION_IDS[place] for place in places]
    return owner_id.strip(), normalized_answers, hotel_band, destination_ids


def _saved_trip_response(trip: dict) -> dict:
    return {
        "id": trip["trip_id"],
        "ownerId": trip["owner_id"],
        "createdAt": trip["created_at"],
        "hotelBand": trip["hotel_band"],
        "answers": trip["answers"],
    }


def list_saved_trips(owner_id: str) -> list[dict]:
    return [
        _saved_trip_response(trip)
        for trip in load_demo_trip_fixtures()
        if trip.get("owner_id") == owner_id
    ]


def save_trip_plan(body: dict, trip_id: str | None = None) -> dict:
    owner_id, answers, hotel_band, destination_ids = _validate_trip_plan(body)
    with _TRIPS_WRITE_LOCK:
        trips = load_demo_trip_fixtures()
        existing = next(
            (
                trip for trip in trips
                if trip.get("trip_id") == trip_id and trip.get("owner_id") == owner_id
            ),
            None,
        ) if trip_id is not None else None

        if trip_id is not None and existing is None:
            raise FileNotFoundError("Trip not found for this account")
        if existing is None:
            trip_id = f"trip-{uuid.uuid4().hex[:12]}"
            existing = {
                "trip_id": trip_id,
                "owner_id": owner_id,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "pdf_filename": DEFAULT_DEMO_PDF,
            }
            trips.insert(0, existing)

        destination_names = [
            DESTINATION_ALIASES[destination_id][0]
            for destination_id in destination_ids
        ]
        existing.update({
            "traveler_id": owner_id,
            "owner_id": owner_id,
            "trip_name": " and ".join(destination_names) + " trip",
            "start_date": answers["startDate"],
            "end_date": answers["endDate"],
            "destination_ids": destination_ids,
            "answers": answers,
            "hotel_band": hotel_band,
        })
        _write_demo_trip_fixtures(trips)
        return _saved_trip_response(existing)


def build_demo_trips_response() -> dict:
    processed_pdfs = {}
    trip_results = []
    for trip in load_demo_trip_fixtures():
        if not isinstance(trip, dict):
            raise RuntimeError("Demo trip fixture has an invalid record")
        filename = trip.get("pdf_filename")
        if not isinstance(filename, str):
            raise RuntimeError("Demo trip fixture has an invalid PDF filename")
        if filename not in processed_pdfs:
            processed_pdfs[filename] = process_saved_pdf(filename)
        report, segments = processed_pdfs[filename]

        start = parse_requested_date(trip.get("start_date"))
        end = parse_requested_date(trip.get("end_date"))
        if end < start or (end - start).days > 60:
            raise RuntimeError("Demo trip fixture has an invalid date range")
        destination_ids = trip.get("destination_ids")
        if (
            not isinstance(destination_ids, list)
            or not destination_ids
            or any(destination_id not in DESTINATION_IDS for destination_id in destination_ids)
        ):
            raise RuntimeError("Demo trip fixture has invalid destinations")

        daily_results = {destination_id: [] for destination_id in DESTINATION_IDS}
        current_date = start
        while current_date <= end:
            status_response = build_status_response(
                report,
                segments,
                current_date,
                mode="demo_replay",
            )
            for destination_id, assessment in status_response["destinations"].items():
                daily_results[destination_id].append(assessment)
            current_date = date.fromordinal(current_date.toordinal() + 1)

        available_statuses = {}
        for destination_id, results in daily_results.items():
            destination_status = max(
                (result["status"] for result in results),
                key=STATUS_PRIORITY.__getitem__,
            )
            reason_result = next(
                result for result in results
                if result["status"] == destination_status
            )
            evidence_by_id = {
                evidence["segment_id"]: evidence
                for result in results
                for evidence in result["evidence"]
            }
            available_statuses[destination_id] = {
                "status": destination_status,
                "reason": reason_result["reason"],
                "evidence": list(evidence_by_id.values()),
            }

        per_destination = {
            destination_id: available_statuses[destination_id]
            for destination_id in destination_ids
        }
        overall_status = "safe"
        for destination_id in destination_ids:
            destination_status = per_destination[destination_id]["status"]
            if STATUS_PRIORITY[destination_status] > STATUS_PRIORITY[overall_status]:
                overall_status = destination_status

        trip_results.append({
            "trip_id": trip.get("trip_id"),
            "traveler_id": trip.get("traveler_id"),
            "trip_name": trip.get("trip_name"),
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
            "destination_ids": destination_ids,
            "status": overall_status,
            "destination_statuses": per_destination,
            "available_destination_statuses": available_statuses,
            "pdf_filename": filename,
            "advisory_issue_date": report.get("advisory_issue_date"),
            "advisory_hazard_date_range": report.get("hazard_date_range"),
        })

    return {
        "source": {
            "mode": "demo_replay",
            "banner": "DEMO DATA - SYNTHETIC TRIPS, REAL PDF ANALYSIS - NOT LIVE",
            "pdf_filenames": sorted(processed_pdfs),
        },
        "trips": trip_results,
    }


def _run_live_pipeline() -> tuple[dict, list[dict]]:
    command = [sys.executable, str(MODEL_DIR / "run_latest.py")]
    try:
        result = subprocess.run(
            command,
            cwd=MODEL_DIR,
            check=False,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=300,
        )
    except (OSError, subprocess.SubprocessError) as error:
        raise RuntimeError(f"Could not run the live NDMA pipeline: {error}") from error
    if result.returncode != 0:
        details = (result.stderr.strip() or result.stdout.strip())[-1000:]
        raise RuntimeError(f"Live NDMA pipeline failed: {details}")

    try:
        with LATEST_RESULTS.open(encoding="utf-8") as results_file:
            output = json.load(results_file)
    except (OSError, json.JSONDecodeError) as error:
        raise RuntimeError(f"Could not read the latest prediction results: {error}") from error
    report = output.get("pdf_report")
    segments = output.get("segments")
    if not isinstance(report, dict) or not isinstance(segments, list):
        raise RuntimeError("Latest prediction results have an invalid format")
    return report, segments


def _read_json_body(handler: BaseHTTPRequestHandler) -> dict:
    try:
        content_length = int(handler.headers.get("Content-Length", "0"))
    except ValueError as error:
        raise ValueError("Content-Length must be an integer") from error
    if content_length < 0 or content_length > MAX_REQUEST_BYTES:
        raise ValueError("Request body is too large")
    raw_body = handler.rfile.read(content_length)
    if not raw_body:
        return {}
    try:
        body = json.loads(raw_body)
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError("Request body must be valid JSON") from error
    if not isinstance(body, dict):
        raise ValueError("Request body must be a JSON object")
    return body


class AdvisoryRequestHandler(BaseHTTPRequestHandler):
    server_version = "TravelAdvisoryBackend/1.0"

    def _send_json(self, status_code: int, payload: dict) -> None:
        encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.end_headers()
        self.wfile.write(encoded)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.end_headers()

    def do_GET(self) -> None:
        parsed_url = urlsplit(self.path)
        if parsed_url.path == "/api/v1/health":
            self._send_json(200, {"status": "ok"})
            return
        if parsed_url.path == "/api/v1/demo/trips":
            try:
                self._send_json(200, build_demo_trips_response())
            except (OSError, RuntimeError, ValueError) as error:
                self._send_json(502, {"error": "demo_pipeline_failed", "message": str(error)})
            return
        if parsed_url.path == "/api/v1/trips":
            owner_id = parse_qs(parsed_url.query).get("owner_id", [None])[0]
            if not isinstance(owner_id, str) or not owner_id.strip():
                self._send_json(
                    400,
                    {"error": "invalid_request", "message": "owner_id is required"},
                )
                return
            try:
                self._send_json(200, {"trips": list_saved_trips(owner_id)})
            except (OSError, RuntimeError, ValueError) as error:
                self._send_json(502, {"error": "trips_unavailable", "message": str(error)})
            return
        if parsed_url.path != "/api/v1/status":
            self._send_json(404, {"error": "not_found"})
            return

        query = parse_qs(parsed_url.query)
        try:
            requested_date = parse_requested_date(query.get("date", [None])[0])
        except ValueError as error:
            self._send_json(400, {"error": "invalid_date", "message": str(error)})
            return

        with _LIVE_LOCK:
            snapshot = _LIVE_SNAPSHOT
        if snapshot is None:
            self._send_json(
                503,
                {
                    "error": "live_data_not_loaded",
                    "message": "Refresh the live advisory before requesting trip status.",
                },
            )
            return
        response = build_status_response(
            snapshot["report"],
            snapshot["segments"],
            requested_date,
            mode="live",
            refreshed_at=snapshot["refreshed_at"],
        )
        self._send_json(200, response)

    def do_POST(self) -> None:
        parsed_url = urlsplit(self.path)
        if parsed_url.path == "/api/v1/trips":
            try:
                trip = save_trip_plan(_read_json_body(self))
                self._send_json(201, {"trip": trip})
            except ValueError as error:
                self._send_json(400, {"error": "invalid_request", "message": str(error)})
            except (OSError, RuntimeError) as error:
                self._send_json(500, {"error": "trip_save_failed", "message": str(error)})
            return
        if parsed_url.path not in (
            "/api/v1/live/refresh",
            "/api/v1/demo/replay",
        ):
            self._send_json(404, {"error": "not_found"})
            return

        try:
            body = _read_json_body(self)
            requested_date = parse_requested_date(body.get("date"))
            if parsed_url.path == "/api/v1/live/refresh":
                report, segments = _run_live_pipeline()
                refreshed_at = datetime.now(timezone.utc).isoformat()
                snapshot = {
                    "report": report,
                    "segments": segments,
                    "refreshed_at": refreshed_at,
                }
                global _LIVE_SNAPSHOT
                with _LIVE_LOCK:
                    _LIVE_SNAPSHOT = snapshot
                response = build_status_response(
                    report,
                    segments,
                    requested_date,
                    mode="live",
                    refreshed_at=refreshed_at,
                )
            else:
                filename = body.get("pdf_filename", DEFAULT_DEMO_PDF)
                report, segments = process_saved_pdf(filename)
                response = build_status_response(
                    report,
                    segments,
                    requested_date,
                    mode="demo_replay",
                )
            self._send_json(200, response)
        except ValueError as error:
            self._send_json(400, {"error": "invalid_request", "message": str(error)})
        except FileNotFoundError as error:
            self._send_json(404, {"error": "pdf_not_found", "message": str(error)})
        except (OSError, RuntimeError, subprocess.SubprocessError) as error:
            self._send_json(502, {"error": "pipeline_failed", "message": str(error)})

    def do_PUT(self) -> None:
        parsed_url = urlsplit(self.path)
        prefix = "/api/v1/trips/"
        if not parsed_url.path.startswith(prefix):
            self._send_json(404, {"error": "not_found"})
            return
        trip_id = parsed_url.path[len(prefix):]
        if not trip_id or "/" in trip_id:
            self._send_json(404, {"error": "not_found"})
            return
        try:
            trip = save_trip_plan(_read_json_body(self), trip_id)
            self._send_json(200, {"trip": trip})
        except ValueError as error:
            self._send_json(400, {"error": "invalid_request", "message": str(error)})
        except FileNotFoundError as error:
            self._send_json(404, {"error": "trip_not_found", "message": str(error)})
        except (OSError, RuntimeError) as error:
            self._send_json(500, {"error": "trip_save_failed", "message": str(error)})


def main() -> None:
    host = os.environ.get("BACKEND_HOST", "0.0.0.0")
    port = int(os.environ.get("BACKEND_PORT", "8000"))
    server = ThreadingHTTPServer((host, port), AdvisoryRequestHandler)
    print(f"Travel advisory backend listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping travel advisory backend.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
