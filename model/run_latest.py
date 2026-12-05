"""Download and incrementally process the newest NDMA advisory PDF."""

from __future__ import annotations

import hashlib
import csv
import html.parser
import os
import re
import subprocess
import sys
import json
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


SITE_URL = "https://ndma.gov.pk/advisories"
MAX_PDF_BYTES = 40 * 1024 * 1024
USER_AGENT = "TravellingAppAdvisoryFetcher/1.0 (official NDMA advisories page)"
LATEST_RESULTS_JSON = "latest_predictions.json"


class AdvisoryLinks(html.parser.HTMLParser):
    """Collect PDF links in the order they appear on the advisories page."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.pdf_urls: list[str] = []
        self._anchor_href: str | None = None
        self._anchor_text: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href")
        if href:
            self._anchor_href = href.strip()
            self._anchor_text = []

    def handle_data(self, data: str) -> None:
        if self._anchor_href is not None:
            self._anchor_text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() != "a" or self._anchor_href is None:
            return
        link_text = " ".join(" ".join(self._anchor_text).split())
        target = urllib.parse.urlparse(self._anchor_href)
        if target.path.lower().endswith(".pdf") and ("view" in link_text.lower() or not link_text):
            self.pdf_urls.append(self._anchor_href)
        self._anchor_href = None
        self._anchor_text = []


def fetch_latest_pdf_url() -> str:
    request = urllib.request.Request(SITE_URL, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        page_url = response.geturl()
        page_host = (urllib.parse.urlparse(page_url).hostname or "").lower()
        if page_host != "ndma.gov.pk" and not page_host.endswith(".ndma.gov.pk"):
            raise RuntimeError(f"Unexpected redirect away from NDMA: {page_url}")
        page = response.read(8 * 1024 * 1024 + 1)
    if len(page) > 8 * 1024 * 1024:
        raise RuntimeError("NDMA advisories page exceeded the 8 MiB safety limit.")

    parser = AdvisoryLinks()
    parser.feed(page.decode("utf-8", errors="replace"))
    if not parser.pdf_urls:
        raise RuntimeError("No PDF advisory links were found on the NDMA page.")

    latest_url = urllib.parse.urljoin(page_url, parser.pdf_urls[0])
    parsed = urllib.parse.urlparse(latest_url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" or (host != "ndma.gov.pk" and not host.endswith(".ndma.gov.pk")):
        raise RuntimeError(f"The newest advisory link is not a trusted NDMA HTTPS URL: {latest_url}")
    return latest_url


def download_pdf(url: str) -> tuple[bytes, str]:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        final_url = response.geturl()
        host = (urllib.parse.urlparse(final_url).hostname or "").lower()
        if host != "ndma.gov.pk" and not host.endswith(".ndma.gov.pk"):
            raise RuntimeError(f"PDF download redirected away from NDMA: {final_url}")
        content = response.read(MAX_PDF_BYTES + 1)
    if len(content) > MAX_PDF_BYTES:
        raise RuntimeError("The advisory PDF exceeded the 40 MiB safety limit.")
    if not content.startswith(b"%PDF-"):
        raise RuntimeError("NDMA's latest advisory link did not return a valid PDF file.")
    return content, final_url


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def write_latest_predictions(
    results_path: Path,
    extracted: dict[str, Any],
    predictions: list[dict[str, Any]],
) -> None:
    segments = extracted.get("segments", [])
    if len(segments) != len(predictions):
        raise ValueError(
            f"Received {len(predictions)} predictions for {len(segments)} segments."
        )

    for segment, prediction in zip(segments, predictions):
        segment.update(
            predicted_label=prediction["label"],
            class2_probability=prediction["class2_probability"],
            uncertain=prediction["uncertain"],
        )
        if "rule_screened" in prediction or "matched_pattern" in prediction:
            if "rule_screened" not in prediction or "matched_pattern" not in prediction:
                raise ValueError("Prediction contains incomplete rule-screen metadata.")
            if prediction["rule_screened"]:
                matched_pattern = prediction["matched_pattern"]
                if not isinstance(matched_pattern, str) or not matched_pattern:
                    raise ValueError(
                        "A rule-screened prediction must name its matched pattern."
                    )
                segment["rule_screened"] = True
                segment["matched_pattern"] = matched_pattern

    output = {
        "pdf_report": extracted.get("pdf_report", {}),
        "model": "severity_classifier/severity_model.joblib",
        "segments": segments,
    }
    temporary_results = results_path.with_suffix(".json.part")
    try:
        with temporary_results.open("w", encoding="utf-8") as results_file:
            json.dump(output, results_file, ensure_ascii=False, indent=2)
        os.replace(temporary_results, results_path)
    finally:
        if temporary_results.exists():
            temporary_results.unlink()


def find_existing_copy(project_dir: Path, digest: str) -> Path | None:
    folder = project_dir / "AdvisoryPDFs"
    if not folder.is_dir():
        return None
    for path in folder.glob("*.pdf"):
        try:
            file_hash = hashlib.sha256(path.read_bytes()).hexdigest()
        except OSError:
            continue
        if file_hash == digest:
            return path
    return None


def _safe_pdf_name(url: str) -> str:
    url_name = Path(urllib.parse.unquote(urllib.parse.urlparse(url).path)).name
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", url_name).strip("._")
    if not safe_name.lower().endswith(".pdf"):
        safe_name = "latest_ndma_advisory.pdf"
    return safe_name


def _available_destination(directory: Path, safe_name: str, digest: str) -> Path:
    destination = directory / safe_name
    if not destination.exists():
        return destination
    stem = Path(safe_name).stem
    suffix = Path(safe_name).suffix
    candidate = directory / f"{stem}_{digest[:10]}{suffix}"
    counter = 2
    while candidate.exists():
        candidate = directory / f"{stem}_{digest[:10]}_{counter}{suffix}"
        counter += 1
    return candidate


def save_latest_pdf(project_dir: Path, url: str, content: bytes) -> tuple[Path, str]:
    digest = sha256(content)
    existing = find_existing_copy(project_dir, digest)
    if existing:
        print(f"Latest advisory is already present: {existing.relative_to(project_dir)}")
        return existing, digest

    output_dir = project_dir / "AdvisoryPDFs"
    output_dir.mkdir(parents=True, exist_ok=True)
    safe_name = _safe_pdf_name(url)

    destination = _available_destination(output_dir, safe_name, digest)
    temporary = destination.with_suffix(destination.suffix + ".part")
    try:
        with temporary.open("wb") as pdf_file:
            pdf_file.write(content)
        os.replace(temporary, destination)
    finally:
        if temporary.exists():
            temporary.unlink()
    print(f"Downloaded latest advisory: {destination.relative_to(project_dir)}")
    return destination, digest


def _load_processing_state(project_dir: Path) -> dict[str, dict[str, str]]:
    state_path = project_dir / ".ndma_processing.json"
    try:
        with state_path.open(encoding="utf-8") as state_file:
            state = json.load(state_file)
    except FileNotFoundError:
        return {}
    except (OSError, ValueError) as error:
        raise RuntimeError(f"Could not read processing state: {error}") from error
    return state if isinstance(state, dict) else {}


def _save_processing_state(project_dir: Path, state: dict[str, dict[str, str]]) -> None:
    state_path = project_dir / ".ndma_processing.json"
    temporary = state_path.with_suffix(".json.part")
    try:
        with temporary.open("w", encoding="utf-8") as state_file:
            json.dump(state, state_file, indent=2, sort_keys=True)
        os.replace(temporary, state_path)
    finally:
        if temporary.exists():
            temporary.unlink()


def mark_processing(project_dir: Path, digest: str, filename: str, status: str) -> None:
    state = _load_processing_state(project_dir)
    state[digest] = {"filename": filename, "status": status}
    _save_processing_state(project_dir, state)


def was_processed(project_dir: Path, pdf_path: Path, digest: str) -> bool:
    state = _load_processing_state(project_dir)
    if state.get(digest, {}).get("status") == "processed":
        return True

    report_path = project_dir / "run_report.csv"
    if not report_path.is_file():
        return False
    try:
        with report_path.open(encoding="utf-8-sig", newline="") as report_file:
            reported_files = {row.get("pdf_filename", "") for row in csv.DictReader(report_file)}
    except (OSError, csv.Error):
        return False

    folder = project_dir / "AdvisoryPDFs"
    if not folder.is_dir():
        return False
    for candidate in folder.glob("*.pdf"):
        try:
            if candidate.name in reported_files and sha256(candidate.read_bytes()) == digest:
                mark_processing(project_dir, digest, candidate.name, "processed")
                return True
        except OSError:
            continue
    return False


def main() -> int:
    project_dir = Path(__file__).resolve().parent
    extractor = project_dir / "extract_segments.py"
    results_path = project_dir / LATEST_RESULTS_JSON
    if not extractor.is_file():
        print(f"Extractor was not found: {extractor}", file=sys.stderr)
        return 1

    try:
        pdf_url = fetch_latest_pdf_url()
        print(f"Latest advisory PDF: {pdf_url}")
        pdf_content, final_url = download_pdf(pdf_url)
        if final_url != pdf_url:
            print(f"PDF redirected to: {final_url}")
        existing_copy = find_existing_copy(project_dir, sha256(pdf_content))
        pdf_path, digest = save_latest_pdf(project_dir, final_url, pdf_content)
        if (
            existing_copy is not None
            and results_path.is_file()
            and was_processed(project_dir, pdf_path, digest)
        ):
            print("Latest advisory was already processed successfully; nothing to append.")
            return 0
        mark_processing(project_dir, digest, pdf_path.name, "pending")
    except (urllib.error.URLError, TimeoutError, OSError, RuntimeError, ValueError) as error:
        print(f"Could not fetch the latest NDMA advisory: {error}", file=sys.stderr)
        return 1

    print(f"Extracting and classifying segments from {pdf_path.name} only...")
    temporary_segments = project_dir / "latest_segments.json.part"
    try:
        result = subprocess.run(
            [
                sys.executable,
                str(extractor),
                "--file",
                str(pdf_path),
                "--json-output",
                str(temporary_segments),
            ],
            cwd=project_dir,
            check=False,
        )
    except OSError as error:
        print(f"Could not start extract_segments.py: {error}", file=sys.stderr)
        return 1
    if result.returncode != 0:
        if temporary_segments.exists():
            temporary_segments.unlink()
        return result.returncode

    try:
        with temporary_segments.open(encoding="utf-8") as segments_file:
            extracted = json.load(segments_file)
        from severity_classifier.predict_severity import predict

        segments = extracted.get("segments", [])
        predictions = predict([segment["segment_text"] for segment in segments])
        write_latest_predictions(results_path, extracted, predictions)
        mark_processing(project_dir, digest, pdf_path.name, "processed")
        print(f"Successfully classified {len(segments)} segments.")
        print(f"Results overwritten: {results_path.name}")
        return 0
    except (
        OSError,
        ImportError,
        KeyError,
        TypeError,
        ValueError,
        RuntimeError,
        json.JSONDecodeError,
    ) as error:
        print(f"Could not classify the extracted segments: {error}", file=sys.stderr)
        return 1
    finally:
        if temporary_segments.exists():
            temporary_segments.unlink()
        temporary_results = results_path.with_suffix(".json.part")
        if temporary_results.exists():
            temporary_results.unlink()


if __name__ == "__main__":
    raise SystemExit(main())
