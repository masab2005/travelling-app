# Disaster-Aware Travel Planner

Final-year project. A travel planner for northern Pakistan that checks NDMA
weather advisories against the user's itinerary and offers to repair the
plan when a stop becomes unsafe.

## Scope right now: frontend and advisory backend

The React Native (Expo) frontend lives here alongside a small HTTP backend
described in the repository-root `API_CONTRACT.md`. The Alerts tab reads the
backend's synthetic demo trips and labels their PDF-based predictions as demo
replay, never live warnings. Saved trips in My Trips are loaded from the
JSON-backed mock API. Repair suggestions replace affected stops; the selected
plan updates the existing trip in that JSON file.

The travel dataset is bundled for offline itinerary and cost calculations.
To run the backend on the same computer, start it from the repository root
with `python backend/server.py`. For a phone on the same Wi-Fi network, set
`EXPO_PUBLIC_API_URL` to the computer's LAN address before starting Expo.

## Data

The travel dataset behind the planner lives alongside this project:
9 locations, 10 attractions and 10 hotels per location, all road
distances among them plus 10 starting cities, and daily costs. All prices
in PKR, 2026, indicative for planning and demo, not booking-grade.

## Status

The frontend includes account flows, trip setup, and itinerary screens.
After setup, users compare three collapsed hotel-tier options, inspect
their itineraries and suggested hotels, and explicitly approve one before
it is saved. The hotel catalog is bundled from `destination_data/hotels.csv`.
The mock API has no authentication and is for local development only.
