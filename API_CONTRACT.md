# Travel advisory backend API

The backend runs at `http://<computer-on-your-network>:8000`. Start it from the
repository root:

```powershell
python -m pip install -r backend/requirements.txt
python backend/server.py
```

For an Expo device, use the computer's LAN IP instead of `localhost`. The
backend enables CORS for local app development and has no authentication; do
not expose it to the public internet.

The frontend reads `EXPO_PUBLIC_API_URL` and defaults to
`http://localhost:8000`. On PowerShell, set it to the computer's LAN URL when
running on a physical phone, then restart Expo:

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://192.168.1.20:8000'
npx expo start
```

## Status values

Every successful status response contains all nine destination IDs:
`hunza`, `skardu`, `gilgit`, `naran`, `swat`, `murree_galliyat`, `chitral`,
`dir`, and `neelum_valley`.

| Status | Meaning |
| --- | --- |
| `safe` | A successful advisory processing run found no matching class-1 or class-2 segment for this destination and date. |
| `caution` | The model assigned class 1 (potential disruption / watch out). |
| `alert` | The model assigned class 2 (direct restriction / red alert). |

These are the only traveler-facing statuses. The model still returns its
`uncertain` flag and class-2 probability as evidence metadata; uncertainty does
not create a fourth status or override the predicted class.

Missing or failed processing must not be interpreted as safe. Before a live
refresh succeeds, `GET /api/v1/status` returns HTTP 503. A processing failure
returns an error response. `safe` is assigned only after a successful run has
produced a valid report and segments list, including when there are no matching
segments. A successful run uses the extractor's inclusive
`hazard_date_range`; segments with missing or unparseable dates do not match.

When multiple segments match, `alert` takes priority over `caution`, which
takes priority over `safe`. The reason and evidence are from the highest
applicable status.

## Endpoints

### `GET /api/v1/health`

Returns `{"status":"ok"}` when the HTTP service is running.

### `POST /api/v1/live/refresh`

Fetches and processes the current official NDMA advisory using the existing
`model/run_latest.py` runner, then returns statuses for the requested date.
The successful result is held in memory; refresh again after restarting the
server.

Request:

```json
{"date":"2026-12-01"}
```

### `GET /api/v1/status?date=YYYY-MM-DD`

Returns the last successful live refresh for the requested date. It returns
HTTP 503 with `live_data_not_loaded` until a live refresh succeeds.

### `POST /api/v1/demo/replay`

Runs the extractor and model on a real PDF already in `model/AdvisoryPDFs/`.
The response always has `source.mode: "demo_replay"` and the banner
`"DEMO REPLAY - NOT LIVE"`.

Request:

```json
{
  "date":"2022-07-22",
  "pdf_filename":"3iyC2tAw2TEctS2IMPJw.pdf"
}
```

`pdf_filename` is optional and defaults to the saved landslide advisory above.
That PDF contains a landslide segment covering July 20–26, 2022; its current
model prediction is class 2 with a 97.5% class-2 probability. This is historical
demo data, not a current warning.

### `GET /api/v1/demo/trips`

Loads synthetic saved trips from `backend/data/demo_trips.json`, then runs the
extractor and model on each referenced real saved PDF. Trip statuses are
computed from those predictions and the trip's destination/date range; they
are not hardcoded in the fixture. Each trip includes
`available_destination_statuses` for all nine destinations, allowing the app
to suggest replacements only when a successfully processed advisory has no
matching caution or alert for that destination and date range. Each trip also
includes `advisory_hazard_date_range` from the processed PDF report, or `null`
when the report does not provide one. The response is always marked
`DEMO DATA - SYNTHETIC TRIPS, REAL PDF ANALYSIS - NOT LIVE`.

The overall trip status is the highest status found across its destinations
and dates (`alert` > `caution` > `safe`). Each trip also includes
`destination_statuses` with per-destination status, reason, and evidence.

## Response shape

`POST /api/v1/demo/replay` and successful live status requests return one
status for each destination:

```json
{
  "date":"2022-07-22",
  "source":{
    "mode":"demo_replay",
    "banner":"DEMO REPLAY - NOT LIVE",
    "data_loaded":true,
    "pdf_filename":"3iyC2tAw2TEctS2IMPJw.pdf",
    "advisory_issue_date":"19 July 2022",
    "hazard_date_range":"2022-07-20 to 2022-07-26",
    "last_refreshed_at":null
  },
  "destinations":{
    "hunza":{
      "status":"alert",
      "reason":"The model classified this as class 2 (red alert).",
      "evidence":[{
        "segment_id":"3iyC2tAw2TEctS2IMPJw_08",
        "text":"Rainfall may trigger landslides ...",
        "predicted_label":2,
        "class2_probability":0.9751561326,
        "uncertain":false,
        "hazard_date_range":"2022-07-20 to 2022-07-26"
      }]
    },
    "gilgit":{
      "status":"safe",
      "reason":"No class-1 or class-2 segment in the successfully processed advisory covers this destination and date.",
      "evidence":[]
    }
  }
}
```

`GET /api/v1/demo/trips` has a `source` object and a `trips` array. A trip
record includes `trip_id`, `traveler_id`, `trip_name`, `start_date`,
`end_date`, `destination_ids`, overall `status`, `destination_statuses`,
`available_destination_statuses`, `pdf_filename`, `advisory_issue_date`, and
`advisory_hazard_date_range`.

### `GET /api/v1/trips?owner_id=demo`

Returns saved plans for the supplied mock account ID in the JSON file. The
response includes each plan's ID, owner, creation time, hotel band, and the
wizard answers needed to display its itinerary. `owner_id` is a demo filter,
not authentication.

### `POST /api/v1/trips`

Creates a saved plan in `backend/data/demo_trips.json`. The request uses the
current mock account ID and the selected wizard plan:

```json
{
  "ownerId": "demo",
  "hotelBand": "mid",
  "answers": {
    "city": "Islamabad",
    "startDate": "2026-12-12",
    "endDate": "2026-12-16",
    "places": ["hunza", "skardu"],
    "interests": ["nature"],
    "budgetPkr": 60000,
    "travelers": 2,
    "priority": "interests"
  }
}
```

### `PUT /api/v1/trips/{trip_id}`

Replaces the selected plan for an existing trip owned by the supplied mock
account. The body is the same as `POST`; the trip ID stays the same, and its
destination list, dates, preferences, and hotel band are saved to the JSON
file. The alert screen recalculates its status from the referenced PDF on its
next load.

The app suggests replacements only from destinations with an explicit `safe`
result in the saved advisory analysis. If there are not enough safe stops to
replace all affected stops, and the report provides an advisory date range,
the app instead suggests moving the trip to start the day after that range
ends. It keeps the original stops and trip length, shows the same three
hotel-price options, and clearly says that the advisory does not cover the
suggested dates (not that conditions are guaranteed safe). The user chooses
one of the three options, then the app saves the revised answers using `PUT`.
Alerts lists only trips with `caution` or `alert`; safe trips remain in My
Trips.

## Limits

- Live refresh depends on network access to the official NDMA page.
- Each refresh uses the newest advisory only; it does not merge older advisories.
- No SQL database or authentication is used. Live refresh state is lost when
  the process restarts.
- Mock-account trips and approved plans are persisted in the JSON fixture; do
  not expose this unauthenticated development API to the public internet.
- Demo replay processes saved PDFs and is always marked historical demo data.
- The backend relies on the extractor's destination and date fields; a missed
  location/date match can affect a computed status.
