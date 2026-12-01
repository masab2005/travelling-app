# AGENTS.md — Disaster-Aware Travel Planner

Rules for any AI writing code in this repo. Short on purpose: only what cannot be worked out by reading the code.

## Stack
- React Native with Expo, managed workflow. TypeScript, `"strict": true`, plus `noUnusedLocals` / `noUnusedParameters`.
- Navigation: Expo Router (file-based, `app/` is the route map). Do not mix with React Navigation. Only switch if the supervisor explicitly prefers React Navigation.
- State: `useState` / `useReducer` locally, plus ONE Context (or one Zustand store) for favourites + itinerary. No Redux. No TanStack Query (no server).
- Data: bundled JSON in `src/data/`, validated at load (zod or a hand-written guard). Corrupted JSON shows a designed error screen, never a crash or white screen. User data only (favourites, itinerary, settings) in AsyncStorage under versioned keys (`favourites:v1`), wrapped in try/catch.

## Verify before saying "done"
- `npx tsc --noEmit` must pass. Metro strips types and does not typecheck.
- `npm run lint` and `npm test` must pass. `npx expo-doctor` clean after scaffold or upgrade.
- Show the command and its output as evidence. Never claim done on confidence alone.

## Never
- Add a package or change a version without `npm view <name>` evidence and a human yes. Install Expo packages with `npx expo install`, never plain `npm install`.
- Use `any`, `@ts-ignore`, `@ts-expect-error`, or `as any`.
- Weaken a failing check to make it pass: no deleting tests, no suppressing lint/type errors.
- Use web APIs: no `localStorage`, `window`, `document`, `alert()`, no `<div>` / `<span>` / `className` / `onClick`. All text inside `<Text>`. `StyleSheet.create`, camelCase, unitless numbers.
- Import AsyncStorage from `react-native` (removed). Use `@react-native-async-storage/async-storage`.
- Pass whole objects between screens. Pass ids, look the object up from the data layer.
- Leave `TODO`s, commented-out code, or `console.log` in shipped code.

## Structure
- `app/` routes (one file per screen) • `src/components/` • `src/data/` (JSON + typed loader) • `src/types/` • `src/store/` • `src/hooks/` • `src/utils/` (pure, tested) • `src/theme/`
- One component per file, files ~150–250 lines max. Screens compose; they do not parse JSON, filter, or format inline.
- Every screen has four designed states: loading, data, empty, error.
- Lists: `FlatList` with stable `id` keys, memoised rows, `useCallback` renderItem. Never `ScrollView` for a list, never `key={index}`.
- Names are domain words, used everywhere: destination, not place/spot/item in different files. Comments explain why, not what.
