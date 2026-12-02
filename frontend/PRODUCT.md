# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Everyday travelers planning trips to northern Pakistan, including people who
may not know how to interpret formal weather or disaster-advisory language.

## Product Purpose

SafeSafar helps travelers plan trips to northern Pakistan and understand when
hazard advisories may affect their chosen destinations and dates. Success
means a traveler can review a clear trip status, understand which stops need
attention, and make an informed decision about the itinerary.

## Positioning

SafeSafar connects forecast statements in NDMA and PMD advisories to the
destinations and dates in a traveler's itinerary. Instead of leaving travelers
to interpret a long advisory themselves, it presents trip-level and
destination-level statuses and offers a route or date change when a trip needs
review.

## Operating Context

- Travelers choose destinations, dates, interests, budget, and other trip
  preferences, then review and approve one of three hotel-price options.
- My Trips contains saved itineraries. Alerts lists trips marked caution or
  red alert; travelers can open affected-stop details and repair an itinerary.
- The intended audience is ordinary travelers, so user-facing wording should
  be direct and non-technical rather than expose model or backend terminology.
- The project is a final-year project demonstrated to a jury.

## Capabilities and Constraints

- The planner covers nine northern Pakistan destinations: Hunza, Skardu,
  Gilgit, Naran, Swat, Murree/Galliyat, Chitral, Dir, and Neelum Valley.
- The advisory pipeline extracts forecast segments from PDF advisories and
  uses a severity classifier to map them to destinations and dates.
- Traveler-facing statuses are safe, caution (potential disruption), and red
  alert (direct travel risk). Caution is a watch-out, not the red-alert state.
- Repair offers alternative stops only when the processed advisory explicitly
  leaves enough candidate destinations without a matching warning. If it does
  not, and the advisory provides an end date, repair can suggest moving the
  trip after that period while preserving its stops and duration. An advisory
  not covering a date range is not a guarantee of safe conditions.
- The current Expo application supports iOS and Android and runs through Expo
  web for development and review.
- The current FYP backend and account flows are demonstration infrastructure:
  sample trips and approved itinerary changes use JSON files, and the mock
  account API has no authentication. Advisory records shown in the current
  Alerts demo are calculated from saved PDFs, not a continuously refreshed
  live feed.
- The interface should not label the experience with developer-facing
  implementation terms. It must also avoid presenting saved or historical
  advisory results as current conditions.

## Brand Commitments

- Product name: SafeSafar.
- Use plain, traveler-friendly language for safety statuses, explanations,
  and trip actions.

## Evidence on Hand

- Expo app identity and assets: `frontend/app.json` and
  `frontend/assets/images/`.
- Destination and travel-planning data: `frontend/src/data/` and
  `destination_data/`.
- Advisory backend and JSON trip fixtures: `backend/server.py` and
  `backend/data/demo_trips.json`.
- Extractor, severity model, and saved advisory PDFs: `model/`.
- Frontend/backend API behavior: `API_CONTRACT.md`.

## Product Principles

1. Make official advisory language understandable to a non-specialist
   traveler.
2. Connect a warning to the places and dates on the actual itinerary.
3. Keep caution distinct from red alert so a watch-out does not read as a
   direct travel restriction.
4. Treat missing or out-of-period advisory coverage as uncertainty, not proof
   that conditions are safe.
5. Give travelers a practical way to review or revise an affected trip, while
   making no safety guarantees.
