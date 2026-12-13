# Decision log — Weather Dashboard (Task 1)

## 2026-12-13 - Test setup on top of the template

- **Did:** added a global `afterEach` in `vitest.setup.ts` that clears `localStorage`, restores spies and unstubs globals after each test.
- **Options considered:** cleanup inside every test file or one global setup file; `vi.resetAllMocks()` or `vi.restoreAllMocks()`; explicit `cleanup()` or the automatic cleanup of React Testing Library.
- **Decision & justification:** One global setup file, so every test starts with empty `localStorage` and the real `fetch`, and a new test file cannot forget the cleanup; `restoreAllMocks`, because `resetAllMocks` leaves the spy on the object and restore puts the original method back; no explicit `cleanup()`, because with `globals: true` React Testing Library unmounts after each test by itself.
- **Concepts explained:** test isolation (one test must not see data left by another); reset vs restore for `vi.spyOn` spies; how React Testing Library detects a global `afterEach` and cleans up automatically.
- **TODO:** none.

## 2026-12-13 - Units and the stored temperature

- **Did:** the forecast request uses the selected units (`temperature_unit=fahrenheit` for imperial); a Fahrenheit answer is converted to Celsius before it is stored in `weather.tempC` and converted back for display with the item's own `units`; `fahrenheitToCelsius` no longer rounds, rounding happens only in `formatTemperature`, and a test checks every value from -40 to 120 °F (step 0.1).
- **Options considered:** request in the selected units or always in Celsius; store the value in the units it was requested in or always in Celsius; round when storing or only on display. Criteria: what `docs/TASK.md` Feature 3 literally requires, what the fixed field name `tempC` promises, whether the number on screen matches the API answer.
- **Decision & justification:** The task requires fetching in the selected units (`docs/TASK.md`, line 70), but the data model is fixed and `tempC` means Celsius, so a Fahrenheit answer is converted to Celsius before storing and back by the item's `units` on display; rounding only on display, so the screen shows the same number the API returned.
- **Concepts explained:** double rounding: rounding to 0.1 °C before storing and again on display showed 71 of 1601 values from -40 to 120 °F one degree off (for example -38.5 °F was shown as -39 °F).
- **TODO:** none.

## 2026-12-13 - Open-Meteo client: split into functions

- **Did:** `src/api/openMeteo.ts` has `findCity` (geocoding API: city name to coordinates), `fetchCurrentWeather` (forecast API: coordinates and units to current weather) and `searchCityWeather`, which chains both for a new search.
- **Options considered:** one function "city to weather" or separate functions per request plus a wrapper. Criteria: what data a saved location already has when it is refetched; how each piece is tested.
- **Decision & justification:** These are two requests to two different APIs (geocoding: city to coordinates, forecast: coordinates to weather); a saved location already has coordinates, so refetch needs only `fetchCurrentWeather` without searching the city again, and `searchCityWeather` chains both only for a new search; each function does one thing and is easier to test.
- **Concepts explained:** the geocoding and forecast endpoints of Open-Meteo and their answers: a missing `results` key (HTTP 200) when a city is not found, HTTP 400 with `{"error": true, "reason": ...}` for invalid parameters.
- **TODO:** none.

## 2026-12-13 - Open-Meteo client: errors are thrown

- **Did:** the client throws `WeatherApiError` with a readable message for network failures, HTTP errors, non-JSON bodies and unexpected data; an aborted request is rethrown as is; `getErrorMessage` returns the readable text or a generic message for anything else.
- **Options considered:** throw an exception or return a result object (`{ ok: true, data }` / `{ ok: false, error }`). Criteria: where the error is handled (effect, reducer) and what is easier to handle there, `try/catch` or checking `ok`; how cancellation travels.
- **Decision & justification:** `fetch` and async functions already report failures through a rejected promise, and cancellation travels the same way, so throwing is the natural path for this code; the error passes through `searchCityWeather` up to the hook, where one handler catches it, while a result object would need an `ok` check after every call; errors are turned into `WeatherApiError` with a clear message so the user never sees technical details.
- **Concepts explained:** `fetch` does not reject on HTTP errors (404, 500), so `response.ok` has to be checked; `controller.abort(reason)` makes `fetch` reject with that `reason` instead of an `AbortError`, so `isAbortError` alone does not detect every cancellation.
- **TODO:** in `useWeatherSearch` and `useSavedLocationFetch` check `controller.signal.aborted` before `isAbortError`, so a cancellation with any reason is never shown as a network error.

## 2026-12-13 - Open-Meteo client: runtime checks of API answers

- **Did:** `requestJson` returns `Promise<unknown>`; `findCity` and `fetchCurrentWeather` check every field (`isRecord`, `Array.isArray`, `typeof`) before using it.
- **Options considered:** cast the parsed JSON to an interface with `as` or check its shape at runtime. Criteria: TypeScript checks nothing at runtime; the API already answers without `results` when a city is not found.
- **Decision & justification:** `as` checks nothing, it only tells the compiler "trust me"; if the API returns something else, for example no `results` or a string instead of a number, the error shows up far from the place where it can be understood, or the app shows `NaN`; so the answer is `unknown`, every field is checked before use, TypeScript narrows the type by itself, and a wrong answer immediately becomes a readable message.
- **Concepts explained:** narrowing `unknown` with type guards and type predicates (`value is Record<string, unknown>`).
- **TODO:** none.

## 2026-12-13 - Geocoding: "not found" vs a broken answer

- **Did:** `findCity` reports an empty or missing `results` as "City not found" and a broken first result as "unexpected data".
- **Options considered:** one "not found" message for every bad geocoding answer or a separate message for broken data. Criteria: what the user should do next in each case.
- **Decision & justification:** These are different situations that need different actions from the user: "not found" means check the spelling, a broken answer means the problem is on the service side, the name is correct and the user just needs to try again; showing "not found" would make the user correct a name that is already right.
- **Concepts explained:** none.
- **TODO:** empty input is stopped in `SearchBar` (`trim()` and an empty check): no request is sent and "Please enter a city name." is shown.

## 2026-12-13 - Test strategy

- **Did:** unit tests for the API client and the weather utils, the network is replaced with a stub.
- **Options considered:** test behavior or implementation details; real network or a mocked `fetch` (Vitest mocks or MSW). Criteria: what a test should prove, whether it survives refactoring, whether it depends on the network.
- **Decision & justification:** Test behavior, not internals: for the client, what it returns, which URL is sent (units, city name) and which error text comes out in each case (city not found, broken answer, network failure, HTTP 500, not JSON), plus a separate check that a cancellation is rethrown as is; utils are tested as plain functions, including a check of the whole temperature range. The network is mocked with `vi.stubGlobal`: `src/test/fetchMock.ts` gives a fake `fetch` that returns a real `Response` with the needed JSON or status, so no real network runs in tests, and `vitest.setup.ts` removes the stub after every test.
- **Concepts explained:** none.
- **TODO:** a test for `formatTime` together with `WeatherCard`, where it shows "Updated at ...".

> **2026-12-13 - Note:** student asked the AI to go through the code and fix it by itself ("you check, add and fix") - the AI verified the code and the log against each other (no fixes needed) and committed the log; writing feature code stays with the student.

## 2026-12-14 - Saved locations: useReducer

- **Did:** `savedLocationsReducer` in `src/state/savedLocations.ts` with five actions (`added`, `removed`, `refetchRequested`, `fetchSucceeded`, `fetchFailed`), a shared `updateItem` helper and unit tests without rendering.
- **Options considered:** `useState` with an updater in every handler or `useReducer` with one pure function. Criteria: how add, remove and refetch stay consistent; how the per-item `idle -> loading -> success/error` lifecycle is expressed; how the update logic is unit-tested. Reading: `docs/hooks.md`, Basic Hooks (`useState`) and Advanced Hooks (`useReducer`).
- **Decision & justification:** Five transitions plus each item's own `idle -> loading -> success/error` lifecycle; the reducer gathers them in one pure function that is tested without rendering, instead of repeating "find by id, update" in every handler, and `dispatch` is stable.
- **Concepts explained:** a reducer is a plain `(state, action) => newState` function, the component only reports what happened through `dispatch`; React StrictMode calls reducers twice in development to expose impure code.
- **TODO:** ignore `fetchSucceeded` and `fetchFailed` when the item is not in `loading` and return the same state (second line of defense for "ignore stale responses" in Feature 6); move `isRecord` to `src/utils/isRecord.ts`; in components, disable Refetch while an item is loading; in `useSavedLocationFetch`, abort the request when an item is removed and never dispatch after an abort.

## 2026-12-14 - Saved locations: what counts as a duplicate

- **Did:** `isSameLocation` compares latitude, longitude and units; `added` ignores an exact copy.
- **Options considered:** compare by name, by coordinates, or by coordinates and units. Criteria: what makes two saved items really the same; what the user sees when adding a copy.
- **Decision & justification:** Units are part of the item and are chosen at search time, so the same city in Celsius and in Fahrenheit are two different saved items, while the same coordinates and units are an exact copy; coordinates instead of names, because city names repeat.
- **Concepts explained:** none.
- **TODO:** in components, the Add button shows "Saved" and is disabled when the city with the same units is already saved; the ignored `added` in the reducer is only a safety net.

## 2026-12-14 - Saved locations: reset interrupted loading on reload

- **Did:** `hydrateSavedLocations` turns `loading` items into `idle` when the list is read from storage.
- **Options considered:** keep the stored status as is or reset `loading` on load. Criteria: what happens to a request that was running when the page was closed.
- **Decision & justification:** A request that was running died together with the page; without the reset the item would hang in `loading` forever, and the planned effect that fetches items in `loading` would start by itself on every reload.
- **Concepts explained:** none.
- **TODO:** move the storage key, the validators and `hydrateSavedLocations` to `src/state/savedLocationsStorage.ts`, keep the reducer, `createSavedLocation` and `isSameLocation` in `src/state/savedLocations.ts`.

## 2026-12-14 - Saved locations: validate stored data

- **Did:** `isSavedLocation` and `isSavedLocationList` check every field of the data read from `localStorage`.
- **Options considered:** trust the stored data or validate it when reading. Criteria: who else can write to `localStorage`; what a wrong shape does to rendering.
- **Decision & justification:** `localStorage` is an untrusted source (broken data, an old version of the app, manual edits); a wrong shape would break rendering, so the validator rejects it and the app starts with an empty list.
- **Concepts explained:** none.
- **TODO:** none.

## 2026-12-14 - Saved locations: id is created outside the reducer

- **Did:** `createSavedLocation(result, id)` takes the id as an argument.
- **Options considered:** generate the id inside the reducer or pass it in from outside. Criteria: reducer purity; how tests control the id.
- **Decision & justification:** The reducer must be pure, and `crypto.randomUUID()` returns a new value every time; in StrictMode React calls the reducer twice; an id passed from outside is also easy to fix in tests.
- **Concepts explained:** a pure function returns the same result for the same arguments and has no side effects; StrictMode double-invoking reducers in development.
- **TODO:** none.

## 2026-12-14 - Saved locations: review fixes

- **Did:** `isRecord` moved to `src/utils/isRecord.ts` and shared by the API client and the storage validators; `fetchSucceeded` and `fetchFailed` are ignored when the item is not in `loading` (`finishFetch`), and `updateItem` returns the same state for an unknown id; the storage key, the validators and `hydrateSavedLocations` moved to `src/state/savedLocationsStorage.ts`, the reducer, `createSavedLocation` and `isSameLocation` stay in `src/state/savedLocations.ts`.
- **Options considered:** keep a copy of `isRecord` in each module or share one; rely only on aborting requests in effects or also guard in the reducer; keep state and storage code in one module or split them. Criteria: duplication; whether a late response can still change an item; one responsibility per module.
- **Decision & justification:** One shared `isRecord` instead of two copies; the main protection against late responses stays in the effects (an item leaves `loading` only by its own response or by removal, Refetch is disabled while loading, cleanup aborts the request and nothing is dispatched after an abort), and the reducer guard is a cheap second line that is tested without rendering and directly covers "ignore stale responses" from Feature 6; storage code is split from the reducer, because the module did two jobs.
- **Concepts explained:** returning the same state reference when nothing changes, so React can skip the update; checking that with `toBe` instead of `toEqual`.
- **TODO:** disabled Refetch while loading and abort on removal are still to be built in components and `useSavedLocationFetch`.
