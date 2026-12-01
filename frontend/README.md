# Disaster-Aware Travel Planner

Final-year project. A travel planner for northern Pakistan that checks NDMA
weather advisories against the user's itinerary and offers to repair the
plan when a stop becomes unsafe.

## Scope right now: frontend only

This repository holds the React Native (Expo) frontend. There is no
backend or repair engine yet. The travel dataset is bundled for offline
itinerary and cost calculations. In the demo, completed trips are saved
locally per signed-in mock user; advisory data remains clearly marked as
mock data until a backend exists.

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
Saved trips persist locally per signed-in mock user while the backend is
being developed.
