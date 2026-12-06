# SafeSafar frontend

Expo / React Native app for planning trips in northern Pakistan. The current refresh follows the SafeSafar Figma reference and logo sheet: Terracotta & Sand surfaces, Poppins typography, transparent brand mark, clearer demo/model status presentation, and a restrained animated tab indicator. System appearance selects the light or warm charcoal token palette at app startup.

## Requirements

- Node.js **22.13 or newer** (Expo SDK 58 / React Native 0.88 require Node 22+)
- npm 10+
- Expo Go for a physical-device preview, or the relevant Android Studio / Xcode tooling for simulators and native builds
- Python 3 and pip only if you want the local advisory/saved-trip backend

## Install and run the app

```bash
git clone https://github.com/masab2005/travelling-app.git
cd travelling-app/frontend
npm ci
npm start
```

In the Expo terminal, press **w** for web, **a** for an Android emulator, or **i** for the iOS simulator. Alternatively run `npm run web`, `npm run android`, or `npm run ios`.

### Connect the local backend

The Alerts tab and saved-trip API expect the backend on port `8000`. In a second terminal from the repository root:

```bash
cd travelling-app
python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
python backend/server.py
```

The Python requirements include the model stack and can take a while to install. The client defaults to `http://localhost:8000`. If the API runs somewhere else, create `frontend/.env` before starting Expo:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:8000
```

Use `http://10.0.2.2:8000` for the Android Studio emulator, `http://127.0.0.1:8000` for an iOS simulator if needed, or `http://<your-computer-LAN-IP>:8000` for a phone on the same Wi-Fi. For a physical phone, allow port 8000 through the computer firewall. Restart Expo after changing `.env`.

**Safety/demo note:** Alerts are a historical, synthetic demo replay, not live NDMA/PMD warnings. “Reload demo” only refetches the local demo dataset. Verify current official advisories and road conditions before travel. An unavailable assessment does not mean conditions are safe.

## Checks

```bash
npm run typecheck
npm test -- --runInBand
npx eslint .
```

## Assets and branding

The transparent SafeSafar mark is `assets/images/logo-mark.png` and is used in the header, auth headings, splash/preloader, and animated tab indicator. Poppins TTFs and their SIL Open Font License are in `assets/fonts/`. The source design exports used during the refresh are in `brand/figma-reference/`.
