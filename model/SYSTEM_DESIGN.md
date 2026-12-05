# NDMA Advisory Scraper and Extractor: System Design

## Scope and execution path

`run_latest.cmd` is a thin Windows launcher. It invokes the Python interpreter
available as `python`, passes through command-line arguments, and returns the
Python process's exit code. The work is done by `run_latest.py`, which
downloads the newest advisory, invokes `extract_segments.py` for that PDF
alone, classifies the extracted segments through
`severity_classifier/predict_severity.py`, and overwrites
`latest_predictions.json`.

The current output references advisory `6b100365945fb.pdf`. The saved
processing state records its SHA-256 digest as processed. `run_report.csv` is
not present in the current `model` directory.

## 1. Acquisition

`fetch_latest_pdf_url()` requests `https://ndma.gov.pk/advisories` using a
specific user-agent and a 30-second timeout. It checks that the final page URL
still belongs to `ndma.gov.pk` or one of its subdomains, and reads at most
8 MiB plus one byte to detect an oversized page.

`AdvisoryLinks`, an `HTMLParser`, collects anchor links whose URL path ends in
`.pdf` and whose visible text contains “view” (case-insensitive), or whose
visible text is empty. The first qualifying link in page order is assumed to
be the newest advisory. The relative link is resolved against the page URL;
the result must use HTTPS and an NDMA host.

`download_pdf()` retrieves that URL with a 60-second timeout. It checks the
final redirect host, enforces a 40 MiB limit, and requires the content to begin
with the PDF signature `%PDF-`. The downloaded bytes are SHA-256 hashed.

`save_latest_pdf()` stores the PDF under `model/AdvisoryPDFs/`. It first scans
existing PDFs and compares their hashes, so identical content reuses the
existing file. Otherwise it derives a filename from the URL, removes unsafe
characters, and adds a hash suffix if the filename already exists. The PDF is
written to a `.part` file and moved into place with `os.replace()`.

`.ndma_processing.json` maps a PDF's SHA-256 digest to its filename and status,
for example:

```json
{
  "<sha256>": {
    "filename": "6b100365945fb.pdf",
    "status": "processed"
  }
}
```

Before extraction, `main()` marks the downloaded advisory `pending`. It skips
work only when the exact PDF content already exists locally, the current
`latest_predictions.json` exists, and `was_processed()` confirms that digest
was previously processed. `was_processed()` checks the state file first. For
backward compatibility, it can also match a filename in `run_report.csv` to a
local PDF with the same hash, then mark that digest processed in the state
file. State writes use a `.part` file plus `os.replace()`.

## 2. PDF parsing

The runner starts `extract_segments.py` as a subprocess with `--file` pointing
to the one downloaded PDF and `--json-output` pointing to
`latest_segments.json.part`. This selects `run_json_only()`: it calls
`process_single_pdf()` and writes the extraction result to JSON without
updating the historical CSV outputs.

`process_single_pdf()` opens the PDF with PyMuPDF (`fitz.open`) and records
the total page count. For ordinary digital PDFs, it extracts text from every
page, runs each page through `clean_page()`, and joins the cleaned pages into
one document text. `clean_page()` removes known page numbers, government and
NDMA stationery, and known address/header text.

Before parsing the text, the extractor normalizes several bullet glyphs and
joins words split across a hyphenated line break. It does not OCR arbitrary
image content. There is a curated `SCANNED_ADVISORIES_DATA` table keyed by
specific legacy PDF filenames; a matching entry supplies manually transcribed
segments and metadata, and `process_single_pdf()` returns those directly.

For other PDFs, the extractor checks images on up to the first three pages.
An image larger than 400 by 400 pixels sets `has_large_map`. The
`section1_was_image` flag is then true only if there is such an image, no
recognized lettered forecast text before section 2, and the document is not
recognized as a GLOF or water-level alert. This is a flag and processing
heuristic, not OCR: available PDF text is still extracted from every page and
used to form candidate segments.

Long blocks in GLOF or water-level alerts are split further at sentence
boundaries. Other candidate blocks are retained as blocks unless they are
rejected by the segmentation filters described below.

## 3. Metadata

### Advisory issue date

The extractor searches the first 2,500 characters for several variants of a
`Dated:` field, then a `Date:` field. If these do not match, it has two
hard-coded special cases for known opening text:

- `19-21 November 2022` yields `19 November 2022`.
- `29 February to 2 March 2024` yields `29 February 2024`.

If none applies, `advisory_issue_date` is `UNKNOWN`. The year used when parsing
hazard dates is taken from an issue date matching 2021–2027; if no such year is
available, the fallback year is 2024.

### Overall and segment hazard date ranges

The extractor obtains the subject from the first 2,500 characters, then tries
three date-range patterns in order: a range following “from” or “during” in
the subject plus the first 2,000 characters; a range in the subject; and a
shorter range in the subject. It also has a specific fallback for the
29 February–2 March 2024 text. If no range is found, the issue-date string is
used as the input to `parse_date_range()`.

`parse_date_range()` removes parenthetical qualifiers and supports:

1. Day–month to day–month with a year.
2. Day to day–month with a year.
3. Day to day–month without a year, using the fallback year.
4. A single day–month–year.
5. Month–day–year.

Recognized dates are formatted as `YYYY-MM-DD` or
`YYYY-MM-DD to YYYY-MM-DD`. If no pattern matches, the original cleaned input
is returned. A special March 2025 correction changes the year to 2026 only
when the fallback year is 2026 and the text contains `MARCH`.

Each digital segment gets its own date range if a numeric date range is found
inside that block; otherwise it inherits the overall hazard date range.
Relative phrases such as “Thursday to Saturday” do not match the numeric
segment-date patterns, so those segments inherit the overall range. The
curated legacy entries carry their own stored issue and hazard dates.

## 4. Segmentation

After normalization, the extractor splits the text at newlines preceding
lettered items, parenthesized numbers or letters, numbered headings, bullets,
asterisks, arrows, and some `o`-style list markers. The split uses a
look-ahead, so the marker itself remains in the block. Thus a surviving
segment can begin with `a.`, `b.`, or another list marker.

Section labels are inferred rather than produced by a formal document
section parser. Blocks after an `Annex` marker are labelled `Annex - Likely
Impact` when impact-related words appear and `Annex - Forecast` otherwise.
Blocks before a recognized section 2 heading are labelled `Forecast`;
GLOF or water-level narratives can be labelled `Alert Narrative`; other
impact-related blocks are labelled `Likely Impact`; remaining blocks default
to `Forecast`.

A small set of public-precaution headings starts a state in which subsequent
blocks are dropped until a distribution-list, copy-to, cc, or annex heading
ends that state. The precaution heading is dropped. An end-marker block
clears the state and then passes through the ordinary filters; it is usually
discarded there, rather than being unconditionally dropped by the state
transition itself.

A block is rejected if it is shorter than 25 characters, is recognized as a
government directive, distribution-list entry, fragment/header, precaution
text, or non-forecast rainfall statistic, or has no match for a target
location. Extra distribution-list checks also reject matching phrases such as
`DISTRIBUTION LIST` and `Director (Response)`. Page stationery was already
removed by `clean_page()`. This is heuristic filtering; the segment text is
otherwise kept as a normalized block.

## 5. Location matching

The source defines `DIRECT_PATTERNS` and `REGION_PATTERNS`. There is no
`IMPLIED_PATTERNS` symbol in the current extractor; `REGION_PATTERNS` performs
the region-to-location expansion referred to as implied matching.

`DIRECT_PATTERNS` recognizes the nine target locations and selected variants:
Kalam maps to Swat; spelling variants of Galliyat map to Murree/Galliyat; and
Neelam/Neelum with an optional “Valley” maps to Neelum Valley. Gilgit's direct
pattern deliberately avoids treating “Gilgit-Baltistan” or “Gilgit
Baltistan” as a direct city match. The `Dir` pattern is case-sensitive,
unlike most of the other direct patterns.

`REGION_PATTERNS` recognizes:

- Gilgit-Baltistan / G.B. → Hunza, Skardu, Gilgit.
- Khyber Pakhtunkhwa / K.P. / KPK → Naran, Swat, Chitral, Dir.
- Kashmir / AJK variants → Neelum Valley.
- Mansehra or Kaghan → Naran.

For each block, all direct patterns are checked first. All matching region
patterns are then recorded, and their covered locations are added to
`imp_hits` only when that location was not already a direct hit. A segment is
kept only if it has at least one direct or implied target location.

For digital segments, `matched_region` is the alphabetically sorted,
comma-separated set of matching region names, but only when at least one
implied location remains. Consequently, it is blank when region patterns
match but all their covered locations are already direct hits. If multiple
regions hit and at least one location is implied, all matching region names
are included, including a region that may not be the only source of the
remaining implied location. Curated transcriptions use their stored
`matched_region` value.

`location_match_type` gives direct matches precedence. If there are no direct
matches, the weak-label hint determines the implied subtype:
`2` → `implied_full_confidence`, `1` → `implied_discounted`, and `0` →
`implied_routine`. The hint comes from keyword lists in
`get_weak_label_hint()`; it is not the deployed BGE classifier's prediction.
The `none` branch exists, although ordinary digital segments without any
location match have already been discarded.

## 6. Classification handoff

After extraction succeeds, `run_latest.py` reads the temporary JSON and calls
`predict()` with the segment texts in their existing order. It expects one
prediction per segment.

`predict()` first validates that every input is non-empty text, then checks
each segment against the fixed all-clear phrases in
`COMPILED_ALL_CLEAR_PATTERNS`. Matching is whitespace-normalized and
case-insensitive, with word boundaries. A match is returned immediately as
Class 1 with `class2_probability = 0.0`, `uncertain = false`,
`rule_screened = true`, and the matched phrase. Bare “no” or “not” are not
screen patterns.

Only nonmatching segments reach the BGE classifier. `_load_model()` lazily
downloads/resolves the artifact's pinned encoder snapshot, checks its
revision and embedding dimension, loads it on CPU, and caches the encoder in
the process-global `MODEL`. The predictor encodes raw segment text without an
instruction prefix, in batches of 32, with L2 normalization. It checks the
resulting vectors for the expected shape and finite values.

The joblib artifact itself is loaded at predictor-module import time, before
`predict()` is called; the encoder weights are the part loaded lazily after
the screen identifies at least one model-scored segment.

The artifact's logistic-regression classifier produces labels and class
probabilities. `class2_probability` is the probability column corresponding
to class 2, found from `classifier.classes_`. The prediction label comes from
`classifier.predict()`. `uncertain` is true exactly when the absolute
difference between that probability and the artifact's `threshold` is less
than or equal to the artifact's `uncertainty_band`. The predictor returns
`rule_screened = false` and `matched_pattern = null` for model-scored
segments.

The model documentation describes the deployed artifact as balanced logistic
regression over frozen BAAI/bge-base-en-v1.5 embeddings, revision
`a5beb1e3e68b9ab74eb54cfd186867f64f240e1a`, raw text, 768 dimensions, and
L2-normalized embeddings. The runtime reads the classifier and threshold
values from `severity_model.joblib`.

## 7. Output

### `latest_predictions.json`

`write_latest_predictions()` checks that the number of predictions equals the
number of extracted segments. It adds prediction fields to each extracted
segment, then writes a new JSON document to a `.json.part` file and atomically
replaces `latest_predictions.json`. This is an overwrite, not an append.

The top-level schema is:

| Field | Type | Writer/source |
|---|---|---|
| `pdf_report` | object | The `pdf_report` returned by `process_single_pdf()` and serialized by `run_json_only()`. Its fields are listed below. |
| `model` | string | `write_latest_predictions()` sets the fixed value `severity_classifier/severity_model.joblib`. |
| `segments` | array of objects | Extracted segment objects from `process_single_pdf()`, enriched by `write_latest_predictions()`. |

Each `pdf_report` object has the same fields as `REPORT_FIELDS`:

| Field | Type | Meaning and producer |
|---|---|---|
| `pdf_filename` | string | Input basename, produced by `process_single_pdf()`. |
| `advisory_issue_date` | string | Parsed or curated issue date. |
| `hazard_date_range` | string | Overall parsed range or the unparsed fallback string. |
| `section1_was_image` | boolean | Image/text heuristic, or curated value. |
| `total_pages` | integer | PDF page count from `fitz`. |
| `usable_segments_count` | integer | Number of retained segments. |
| `direct_locations_found` | string | Sorted, comma-separated union of direct locations across retained segments. |
| `implied_locations_found` | string | Sorted, comma-separated union of implied locations across retained segments. |
| `status_and_issues` | string | Parsing notes, such as a clean parse, an image-first-section note, or no matching target segments. |

The extractor's segment schema (`SEGMENT_FIELDS`) is:

| Field | Type | Producer/meaning |
|---|---|---|
| `segment_id` | string | `process_single_pdf()` combines the PDF stem with a sequential two-digit number. |
| `pdf_filename` | string | Input PDF basename. |
| `advisory_issue_date` | string | Parsed or curated issue date. |
| `hazard_date_range` | string | Segment-specific parsed range or the overall fallback. |
| `section` | string | Inferred section name or curated section name. |
| `section1_was_image` | boolean | Same document-level image heuristic/value as the report. |
| `source_method` | string | `digital_text` or `manual_transcription`. |
| `segment_text` | string | Retained normalized block or curated transcription. |
| `direct_locations` | string | Comma-separated direct matches. |
| `implied_locations` | string | Comma-separated region-expanded matches. |
| `matched_region` | string | Matching region names under the rules in section 5. |
| `location_match_type` | string | Direct or weak-hint-derived implied subtype. |
| `label` | string | Empty in this live extraction path. |
| `annotator_1_label` | string | Empty in this live extraction path. |
| `annotator_2_label` | string | Empty in this live extraction path. |

`write_latest_predictions()` adds `predicted_label` (integer),
`class2_probability` (number), and `uncertain` (boolean) to each segment.
It adds `rule_screened: true` and `matched_pattern` only when the prediction
was screened. Model-scored segments keep the existing shape; their false/null
screening metadata is not serialized.

### `run_report.csv`

The full-extraction mode, `run_extraction()`, writes a CSV with the exact
`REPORT_FIELDS` header:

```text
pdf_filename,advisory_issue_date,hazard_date_range,section1_was_image,total_pages,usable_segments_count,direct_locations_found,implied_locations_found,status_and_issues
```

The columns have the meanings listed for `pdf_report` above. `run_latest.py`
does not write this CSV: its single-PDF invocation uses `run_json_only()`,
which explicitly avoids the historical CSV outputs. `was_processed()` only
reads `run_report.csv` as a compatibility fallback. The file was absent when
the requested reference files were read.

The extractor's other CSV-writing path also writes `all_segments.csv` and
`labeling_canonical.csv`; those are part of directory/batch extraction, not
the live `run_latest.py` path.

### State update

The processing state is set to `pending` before extraction starts. After
classification and the atomic JSON replacement succeed, `main()` changes the
entry to `processed`. The state is not marked processed on the normal
extraction or classification failure paths.

## 8. Failure behaviour

- **Site unavailable or acquisition rejected:** URL errors, timeouts, file
  errors, invalid redirects, oversize responses, missing PDF links, and
  invalid PDF content are reported to stderr as “Could not fetch the latest
  NDMA advisory”; `main()` returns 1. Processing does not start.
- **Processing state unreadable:** malformed JSON or a read error is raised as
  a state error and reported by the acquisition error handler; a valid
  non-object JSON value is instead treated as an empty state map.
- **Extractor cannot be started:** the error is printed and the process
  returns 1. The already-recorded state remains pending.
- **PDF parsing fails:** the extractor subprocess returns nonzero; the runner
  removes `latest_segments.json.part` if present and returns that exit code.
  The prior `latest_predictions.json` is not replaced, and the digest remains
  pending.
- **Classification or output construction fails:** the runner reports
  “Could not classify the extracted segments”, returns 1, and cleans temporary
  segment/output files. The state is normally still pending. If output
  replacement succeeded but a subsequent state write failed, the new output
  may exist even though the run reports failure and state did not reach
  `processed`.
- **Already processed advisory:** if a local identical PDF and
  `latest_predictions.json` exist and the state/report check confirms the
  digest was processed, the runner prints that there is nothing to append and
  returns 0 without extraction or classification. Otherwise it marks the
  digest pending and attempts processing again.

## Worked trace: the four reference segments

The reference output's `pdf_report` says the source is
`6b100365945fb.pdf`, issue date `2 December 2026`, overall hazard range
`2026-12-04 to 2026-12-05`, nine pages, `section1_was_image: false`, and four
usable segments. The extractor sets `source_method` to `digital_text`; all
three annotation/label fields are empty. `run_latest.py` passes the four
texts, in order, to `predict()`. None matches an all-clear phrase, so all four
are BGE model predictions and no rule-screen metadata is written.

| Segment | Extraction path and fields | Location and date trace | Classification output |
|---|---|---|---|
| `6b100365945fb_01` | `process_single_pdf()` retains the first lettered block, beginning `a. Khyber-Pakhtunkhwa...`; it is labelled `Forecast`. | Direct matches: Swat (also matched by “Kalam”), Chitral, and Dir. Khyber Pakhtunkhwa and Mansehra/Kaghan region patterns imply Naran, so `matched_region` is `Khyber Pakhtunkhwa, Mansehra/Kaghan`. Direct matching wins for `location_match_type`. Its relative weekday range has no numeric match, so it inherits `2026-12-04 to 2026-12-05`. | `predict()` sends it to BGE: label 1, Class 2 probability `0.023937153870818476`, uncertain false. |
| `6b100365945fb_02` | The second lettered block, beginning `b. Punjab/Islamabad...`, is retained as `Forecast`. | “Murree” matches direct location `Murree/Galliyat`. No implied locations remain; `matched_region` is empty. Its relative Friday/Saturday dates inherit the overall hazard range. | BGE: label 1, Class 2 probability `0.0019871390806479017`, uncertain false. |
| `6b100365945fb_03` | The third lettered block, beginning `c. Kashmir/ Gilgit-Baltistan...`, is retained as `Forecast`. | Hunza, Skardu, Gilgit, and Neelum Valley are direct matches. Gilgit-Baltistan and Kashmir region patterns also match, but their covered cities are already direct, leaving no implied locations; therefore `matched_region` is empty and match type is direct. Relative dates inherit the overall range. | BGE: label 1, Class 2 probability `0.02445698804410598`, uncertain false. |
| `6b100365945fb_04` | The impact block beginning `a. Snowfall may cause slippery conditions...` is retained and labelled `Forecast` by the extractor's fallback section logic. | Direct matches: Hunza, Skardu, Naran, Swat (including Kalam), Murree/Galliyat, Chitral, Dir, and Neelum Valley. Mansehra's implied Naran is suppressed because Naran was already direct; `matched_region` is empty. The explicit `4th & 5th December 2026` range parses to `2026-12-04 to 2026-12-05`. | BGE: label 2, Class 2 probability `0.8458126623010196`, uncertain false. |

For each row, the initial segment fields (including ID, text, dates, section,
location fields, and empty annotation fields) come from
`process_single_pdf()`. `run_json_only()` places those rows under `segments`;
`run_latest.py` extracts their `segment_text` values; `predict()` returns the
classification fields; and `write_latest_predictions()` attaches the
prediction fields and writes the final JSON.

## Unclear, unused, or likely legacy details

- The requested name `IMPLIED_PATTERNS` does not exist; region expansion is
  implemented by `REGION_PATTERNS`.
- The website parser assumes the first qualifying PDF link is newest based on
  page order; it does not inspect advisory dates before selecting a link.
- `run_report.csv` is a declared historical output and a duplicate-detection
  fallback, but is absent now and is not generated by the current
  single-advisory runner.
- The weak-label hint is still used for implied `location_match_type` and
  canonical-sheet sampling, but it does not classify the live segments.
- The general 2024 date fallback, two exact-date exceptions, and the
  March-2025-to-2026 correction are hard-coded compatibility logic.
- `MONTHS` assigns the `may` key twice with the same value.
- Image inspection catches all exceptions while examining a page image and
  silently continues, so a failed image inspection can make the image-based
  section flag incomplete.
- `update_canonical_sheet()`, Kappa sampling, and batch CSV generation remain
  in the extractor, but the live runner avoids them by selecting
  `--file --json-output`.
