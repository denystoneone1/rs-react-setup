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
