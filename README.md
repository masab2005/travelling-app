# SafeSafar

**Plan a trip. Understand the advisory. Make an informed change.**

SafeSafar is a travel-planning prototype for northern Pakistan. It helps travelers build an itinerary, review destination- and date-specific advisory results, and understand which stops may need attention. The project includes an Expo / React Native app, a Python API, saved advisory PDFs, and a machine-learning severity pipeline.

> **Important safety note:** The Alerts experience currently shows a historical, synthetic demo based on saved advisory PDFs. It is **not a live NDMA or PMD warning feed** and must not be used as the sole source for travel-safety decisions. Check current official advisories and local road conditions before travelling. An unavailable assessment does not mean conditions are safe.

## Contents

- [Highlights](#highlights)
- [How it fits together](#how-it-fits-together)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Configure the API URL](#configure-the-api-url)
- [Advisory statuses](#advisory-statuses)
- [Tests and quality checks](#tests-and-quality-checks)
- [Project structure](#project-structure)
- [Current limitations](#current-limitations)
- [Contributing](#contributing)

## Highlights

- Build northern Pakistan itineraries with destinations, dates, interests, traveler count, and a direct PKR budget input.
- Compare itinerary options and review saved trips.
- Review destination-specific advisory status and supporting evidence for a trip.
- Explore trip-repair suggestions when an advisory affects planned stops.
- Parse saved PDF advisories and map extracted hazard segments to destinations and dates using the severity model.
- Use the responsive Expo app on iOS, Android, or the web during development.

## How it fits together

```text
Expo / React Native app
        │ HTTP (port 8000)
        ▼
Python API (backend/server.py)
        ├── Trip and demo fixture storage (JSON files)
        └── Advisory pipeline
              ├── PDF extraction (model/extract_segments.py)
              └── Severity prediction (model/severity_classifier/)
```

The app is built with Expo, React Native, TypeScript, and Expo Router. The API serves trip data and advisory results. Demo trip assessments are calculated from saved PDFs and the model pipeline; they are not hard-coded as live conditions. See [`API_CONTRACT.md`](API_CONTRACT.md) for endpoint details and response shapes.

## Requirements

- **Node.js 22.13+** and **npm 10+** for the frontend.
- **Python 3** and **pip** for the backend and model dependencies.
- Expo Go, an Android emulator, or Xcode/iOS Simulator for device testing. Web development is also supported.
- Internet access may be needed when installing Python packages or when the optional live-refresh endpoint fetches an official advisory.

## Run locally

### 1. Get the project

```bash
git clone https://github.com/masab2005/travelling-app.git
cd travelling-app
```

### 2. Start the backend

From the repository root, create a virtual environment and install the backend/model dependencies:

```bash
python -m venv .venv
```

Activate it, then install and run the API:

```bash
# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
# .venv\Scripts\Activate.ps1

python -m pip install -r backend/requirements.txt
python backend/server.py
```

By default, the API listens on `http://0.0.0.0:8000`.

### 3. Start the app

In a second terminal:

```bash
cd frontend
npm ci
npm start
```

Use the Expo CLI prompts to open the app on a device or simulator. For web, run:

```bash
npm run web
```

Other available shortcuts are `npm run android` and `npm run ios` (with the relevant platform tooling installed).

## Configure the API URL

The frontend defaults to `http://localhost:8000`. If the backend is running elsewhere, set `EXPO_PUBLIC_API_URL` in `frontend/.env` **before** starting Expo:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:8000
```

For a physical phone, use the computer's LAN address instead of `localhost`, for example:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
```

For the Android Studio emulator, `http://10.0.2.2:8000` usually reaches the host computer. Restart Expo after changing the variable. Do not commit local environment files or expose this development API publicly.

## Advisory statuses

| Status | Meaning in the API |
| --- | --- |
| `safe` | A successful processing run found no matching class-1 or class-2 advisory segment for that destination and date. It is not a guarantee of safety. |
| `caution` | The model assigned class 1: a potential disruption / watch-out. |
| `alert` | The model assigned class 2: a higher-severity warning or restriction. |

Missing or failed processing is **not** treated as `safe`. Until a live refresh succeeds, the live status endpoint returns an unavailable response. Uncertainty metadata is returned as evidence; it is not a separate traveler-facing status. Full rules and API details are in [`API_CONTRACT.md`](API_CONTRACT.md).

## Tests and quality checks

Run frontend checks from `frontend/`:

```bash
npm run typecheck
npx eslint .
npm test -- --runInBand
```

Run backend tests from `backend/`:

```bash
python -m unittest test_server -v
```

## Project structure

```text
.
├── API_CONTRACT.md          # Backend endpoints and data contract
├── backend/
│   ├── server.py            # HTTP API and trip/advisory orchestration
│   ├── data/                # Demo and saved-trip JSON fixtures
│   └── test_server.py       # Backend tests
├── frontend/
│   ├── app/                 # Expo Router screens and routes
│   ├── src/                 # UI components, services, state, and utilities
│   └── assets/              # Fonts and app imagery
└── model/
    ├── extract_segments.py  # Advisory PDF extraction
    ├── run_latest.py        # Official advisory refresh pipeline
    └── severity_classifier/ # Prediction code and model artifacts
```

## Current limitations

- This is a **demonstration / final-year project**, not a production safety service.
- The current sign-in and account flows are mock/demo flows; the backend has no authentication or database.
- Saved trips are persisted in JSON files. Live-refresh state is held in memory and is lost when the backend restarts.
- The Alerts screen is explicitly marked as historical demo data; it does not continuously monitor official feeds.
- Model output and extracted locations/dates can be imperfect. Always verify with official sources.

## Contributing

Issues and pull requests are welcome. For a useful change, include a short explanation of the user impact and the checks you ran. Please do not include credentials, private environment files, or unreviewed safety claims.

---

**License:** A license file has not yet been added to this repository. Add one before redistributing the project under an open-source license.
