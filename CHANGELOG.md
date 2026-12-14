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

## 2026-12-14 - useLocalStorage: generic hook with an outside validator

- **Did:** decided the shape of the hook: `useLocalStorage<T>(key, initialValue, isValid?)`; not implemented yet.
- **Options considered:** a generic hook that stores any value while the caller validates, or a hook that takes a validator as a parameter. Criteria: Feature 5 asks for a reusable hook; stored data must be checked; who is responsible for the check. Reading: `docs/hooks.md`, Custom Hooks.
- **Decision & justification:** A generic `useLocalStorage<T>(key, initialValue, isValid?)` with the validator passed from outside: the hook knows nothing about weather and works for any key, only the calling code knows the shape of the data, so it passes a type guard, and with broken or foreign data the hook returns `initialValue`.
- **Concepts explained:** none.
- **TODO:** implement the hook and its tests.

## 2026-12-14 - useLocalStorage: the hook only writes, the reducer owns the state

- **Did:** revised the shape of persistence: `useLocalStorage(key, value)` writes every new value in an effect, and `readStorage(key, fallback, isValid)` reads the initial value in the lazy initializer of `useReducer` together with `hydrateSavedLocations`; `isValid` is required. Replaces the signature `useLocalStorage<T>(key, initialValue, isValid?)` from the previous entry. Not implemented yet.
- **Options considered:** A: the hook keeps the value in its own `useState` and returns `[value, setValue]`, so the list lives both in the reducer and in the hook and an effect copies one into the other; B: the hook only saves, the initial value is read once by a plain function in the lazy initializer of `useReducer`. Criteria: one source of truth; extra copying and renders; how `JSON.parse` output becomes `T` without a cast.
- **Decision & justification:** B: the reducer stays the single source of truth, with no copying and no extra render; `isValid` is required so there is no `as T`.
- **Concepts explained:** lazy initialization (`useState(() => ...)`, the third argument of `useReducer`) runs only on the first render; two sources of truth for the same data need syncing and can drift apart.
- **TODO:** implement `readStorage`, `useLocalStorage` and their tests.

## 2026-12-14 - Persistence: file layout and the useSavedLocations hook

- **Did:** decided the layout: `readStorage` lives in `useLocalStorage.ts` next to the hook; a new hook `useSavedLocations` holds `useReducer` with a lazy initializer that calls `readStorage` and `hydrateSavedLocations`, saves through `useLocalStorage` and returns `[locations, dispatch]`. Not implemented yet.
- **Options considered:** keep `useReducer` and its initializer in the component or move them into a separate hook; keep `readStorage` apart from the hook or in the same file; suppress the write on the first mount or keep it. Criteria: Feature 5 asks for persistence in a reusable custom hook, not inline in a component; whether a reviewer finds reading and writing in one place; whether `useLocalStorage` stays generic.
- **Decision & justification:** `readStorage` sits next to the hook, so reading and writing are in one file; `useReducer` with the initializer moves from the component into `useSavedLocations`, so the component has a single call and no persistence code, and `useLocalStorage` stays generic; the write on the first mount is not suppressed, because it is harmless and saves the value right after hydration; tests check the contents of `localStorage`, not the number of `setItem` calls.
- **Concepts explained:** an effect that saves a value also runs on the first mount.
- **TODO:** implement `readStorage`, `useLocalStorage`, `useSavedLocations` and their tests.

## 2026-12-14 - Persistence: hooks implemented

- **Did:** `readStorage` and `useLocalStorage` in `src/hooks/useLocalStorage.ts`, `useSavedLocations` in `src/hooks/useSavedLocations.ts`; tests with `renderHook` cover an empty, broken, foreign and inaccessible storage, restoring with `loading` reset to `idle`, saving every change and a full storage.
- **Options considered:** return a tuple `[locations, dispatch]` or an object `{ locations, dispatch }`; on `QuotaExceededError` tell the user or ignore it silently; swallow every write error or only `DOMException`. Criteria: whether callers rename the values; whether the hook will return more values; what the user loses when saving fails; a clean console; which errors mean a bug in the code.
- **Decision & justification:** An object, because the hook will return more than one value later and with the names `locations` and `dispatch` the order cannot be mixed up, there is no reason to rename them like with `useState` (this replaces the tuple from the "file layout" entry); a full storage is ignored silently, because the console must stay clean and the data in memory is not lost, so the user works normally until a reload; only `DOMException` is swallowed, because the value is always an array of cities, so a `TypeError` from `JSON.stringify` (a circular reference or a `BigInt`) is a programmer error that must be visible and goes to the nearest Error Boundary.
- **Concepts explained:** `renderHook` with `initialProps` and `rerender`; an error thrown inside an effect is caught by the nearest Error Boundary.
- **TODO:** a test for the rethrown non-`DOMException` error in `useLocalStorage`.

## 2026-12-14 - Persistence: test fixes

- **Did:** a test checks that `useLocalStorage` rethrows a `TypeError` for a value `JSON.stringify` cannot serialize (`BigInt`), with `console.error` silenced so the test output stays clean; the "broken or foreign" storage test is split into two independent tests.
- **Options considered:** keep both storage cases in one test or split them. Criteria: the first render writes `[]` to storage, so the combined test depended on the order of its lines.
- **Decision & justification:** Split, following the review remark; no separate justification was asked for this small fix.
- **Concepts explained:** an error thrown in an effect during `renderHook` is rethrown from the render and also reported through `console.error`.
- **TODO:** none.

## 2026-12-14 - SearchBar: state, submit and units selector

- **Did:** decided how `SearchBar` works; not implemented yet.
- **Options considered:** keep the text and units inside `SearchBar` or lift them to the parent; one submit callback or a callback per change; `<form onSubmit>` or `onClick` on the button; `<select>`, a radio group or toggle buttons for units; refetch when units change or only on Search. Criteria: who needs the values and when; what is easy to check in a test; Enter and screen readers; accessible name, keyboard, `getByRole`; the task phrase "the chosen units apply to this search". Reading: React "Sharing State Between Components" and `<input>`, `docs/hooks.md` Basic Hooks (`useState`), RTL queries by role.
- **Decision & justification:** Text and units live inside `SearchBar`, because the parent needs them only at submit time and lifting them would re-render the parent on every keystroke; one callback `onSearch(city, units)` that passes the trimmed city and the units on submit, so a test only checks one call with the right arguments; `<form onSubmit>` with `preventDefault`, so Enter in the field works by itself, and the form is wrapped in `<search>` so screen readers see a search landmark; a `<select>` labelled "Units", because it has an accessible name at once, arrow keys work out of the box and a test finds it with `getByRole('combobox', { name: 'Units' })`; units apply only on Search: they are chosen before a search and belong to that search, switching the selector alone refetches nothing.
- **Concepts explained:** lifting state up re-renders the parent; the `<search>` element gives the search landmark role.
- **TODO:** implement `SearchBar` and its tests; empty input after `trim()` shows "Please enter a city name." and sends no request.

## 2026-12-14 - SearchBar: the search landmark in tests

- **Did:** decided how tests treat the `<search>` wrapper; not implemented yet.
- **Options considered:** keep `<search>` and not query the landmark in tests; `<form role="search">`; `<search role="search">`. Criteria: React Testing Library (aria-query 5.3.0) does not map `<search>` to the `search` role, so `getByRole('search')` does not find it; whether the linter accepts an explicit role.
- **Decision & justification:** Keep `<search>` and do not query the landmark in tests: an explicit role breaks the linter in both places (`prefer-tag-over-role` on the form, `no-redundant-roles` on `<search>`), and tests find the field with `getByRole('searchbox', { name: 'City' })`.
- **Concepts explained:** RTL computes roles through aria-query, which can lag behind browsers; `<input type="search">` has the `searchbox` role.
- **TODO:** none.

## 2026-12-14 - SearchBar: implemented

- **Did:** `src/components/SearchBar.tsx` with a controlled city field (`type="search"`, label "City"), a `UnitsSelect` (label "Units"), `<form onSubmit>` inside `<search>`, the "Please enter a city name." message with `aria-invalid` and `aria-describedby`, and the Search button disabled while `isLoading`; `isUnits` moved to `src/utils/isUnits.ts` and shared with the storage validator; tests type the callback with `ComponentProps<typeof SearchBar>['onSearch']`; a test that did not prove the input was controlled was removed, and the unused `noValidate` was dropped.
- **Options considered:** keep Search enabled while a search is loading or disable it; clear the validation message on every keystroke or on the next valid submit. Criteria: a second parallel search; what the message explains; extra logic in `onChange`.
- **Decision & justification:** Search is disabled while loading, so a second press cannot start a parallel search: while there is no answer the form cannot be submitted again; the validation message stays until the next submit with a non-empty city, because it explains why the last submit did nothing, and clearing it on every keystroke would add extra logic to `onChange`.
- **Concepts explained:** a test should fail when the behavior it names is broken (an uncontrolled input would also show typed text); implicit submission with Enter does nothing when the form's submit button is disabled.
- **TODO:** `useWeatherSearch` still needs its own cleanup (abort on unmount and on a new search); the disabled button does not replace it.

## 2026-12-14 - useWeatherSearch: search through an effect

- **Did:** `src/hooks/useWeatherSearch.ts` keeps the last `request` (with an increasing `id`) and the last `outcome` (with the `requestId` it answers); the effect runs `searchCityWeather` for every new request and aborts it in cleanup; `loading` is derived, not stored; tests with `renderHook` cover idle, loading, success, error, a stale response from a previous search, abort on unmount and a repeated search for the same city, using a `deferred` promise helper in `src/test/deferred.ts`.
- **Options considered:** one state with a status that the effect switches to `loading`, or `request` and `outcome` linked by an id with a derived status; protect against stale responses with abort and an `aborted` check, with a request id, or with both; keep the old result while a new search loads or show only the current request; wrap `search` in `useCallback` or not. Criteria: synchronous `setState` in an effect; whether status and data can drift apart; what happens when an old response arrives after a new search; what the user sees under a new query. Reading: `docs/hooks.md`, Basic Hooks (`useEffect`).
- **Decision & justification:** `loading` is not stored but derived (a new request has no outcome with the same id yet), so the effect never calls `setState` synchronously and the status cannot drift apart from the data; `requestId` links a result to its request, the derived `loading` and the protection against showing a foreign answer rely on it, while the `aborted` check stops a stale response from overwriting the fresh outcome (in the experiment without it the old city was not shown, but the fresh result was lost and the hook hung in `loading`); the old result is not kept during a new search, because Berlin under the query "Paris" is misleading, so the state of the current request is always shown; `useCallback` gives `search` a stable reference that can go into effect dependencies and `memo` components without extra reruns, and it has no dependencies thanks to the functional `setRequest`.
- **Concepts explained:** a test should fail when the guarded code is removed (checked by temporarily removing the `aborted` check: the stale-response test failed); a stable function reference only matters when something compares it (effect dependencies, `memo`).
- **TODO:** a test for a stale error (a rejected `deferred` after abort, line 39).

## 2026-12-14 - WeatherCard and status messages

- **Did:** `src/components/WeatherCard.tsx` shows the name, country, temperature in the given units, the weather description and "Updated at ..." and renders actions passed as `children`; `src/components/StatusMessage.tsx` exports `Loader` (an `<output>` with the `status` role) and `ErrorMessage` (`role="alert"`); `WeatherCard` tests cover metric and imperial output, the update time and the actions.
- **Options considered:** pass actions as `children` or as props such as `onAdd` and `onRemove`. Criteria: which actions each place needs; whether the card stays a pure display component.
- **Decision & justification:** The card does not know its actions: the search result passes its Save button as `children`, so the card stays a display component without a prop for every button.
- **Concepts explained:** `<output>` has the implicit `status` role, so screen readers announce its text.
- **TODO:** tests for `Loader` and `ErrorMessage`; the file name `StatusMessage.tsx` does not match its exports; a check that the country line is not rendered without `country`.

## 2026-12-14 - Search hook and status messages: review fixes

- **Did:** a test checks that a stale error from a previous search is ignored (`deferred` got a `reject`, the slow/fast setup moved to `mockSlowThenFast`); `StatusMessage.tsx` was split into `Loader.tsx` and `ErrorMessage.tsx`, each with a test by role (`status`, `alert`); a `WeatherCard` test checks that no country line is rendered without `country`.
- **Options considered:** none; these close the TODOs of the two previous entries.
- **Decision & justification:** Unresolved (not student's call) - review fixes, no separate decision was asked.
- **Concepts explained:** none.
- **TODO:** none.

## 2026-12-14 - Saved locations list and per-item refetch

- **Did:** `src/components/SavedLocations.tsx` renders the list or an empty state; `src/components/SavedLocationItem.tsx` shows one saved city with a units badge, "No weather data yet." without cached weather, a `Loader` and an `ErrorMessage` inside the item, and Refetch (disabled while loading) and Remove buttons labelled with the city and units; `src/hooks/useSavedLocationFetch.ts` runs the request in an effect when the item is in `loading` and aborts it in cleanup; tests with a `useReducer` harness cover the empty state, the list, removal, abort on removal, refetch in the item's own units and a readable error with the cached weather kept and a clean console.
- **Options considered:** one effect per list item or one hook in the parent that manages all requests; reuse `WeatherCard` for a saved item or keep separate markup; pass `dispatch` down or callbacks such as `onRemove` and `onRefetch`; keep the response handling of `useWeatherSearch` and `useSavedLocationFetch` duplicated or extract it. Criteria: how removing one item aborts only its own request; optional props piling up in `WeatherCard`; how many callbacks the item needs; whether the effect reruns; duplication (DRY).
- **Decision & justification:** One effect per item: each item owns its request, when it is removed it unmounts and the effect cleanup aborts its request by itself, and requests for different cities run independently, while one hook in the parent would have to keep a map of controllers by id and abort a request on removal by hand; separate markup on purpose: a list item is compact (units badge, "No weather data yet.", loader and error inside, its own button labels), and moving all that into `WeatherCard` would fill it with optional props; keep `dispatch`, because the item drives the whole loading cycle (`refetchRequested`, `fetchSucceeded`, `fetchFailed`, `removed`), which would be four callback props, and `dispatch` is stable and does not rerun the effect; extract the shared response handling, because both hooks handle the answer the same way (the `aborted` check, `isAbortError`, `getErrorMessage`) and differ only in the request and in what they do with the result.
- **Concepts explained:** an effect inside a list item is cleaned up when the item unmounts, so removing one item aborts only its own request.
- **TODO:** extract the shared handling into one function (planned as `settleRequest(request, signal, onSuccess, onError)` in `openMeteo.ts`); after that the abort branch of the error handler is covered by the "ignores a stale error" test of `useWeatherSearch`.

## 2026-12-14 - Shared response handling: settleRequest

- **Did:** `settleRequest(request, signal, onSuccess, onError)` in `src/api/openMeteo.ts` ignores the outcome after an abort and turns errors into readable messages; `useWeatherSearch` and `useSavedLocationFetch` call it instead of two copies of the same `then` handlers; its own tests cover success, a readable error, an outcome after abort and an `AbortError`.
- **Options considered:** decided in "Saved locations list and per-item refetch".
- **Decision & justification:** see that entry: both hooks handle the answer the same way and differ only in the request and in what they do with the result.
- **Concepts explained:** none.
- **TODO:** none; the abort branch of the error handler is now covered.

## 2026-12-14 - Error Boundary

- **Did:** `src/components/ErrorBoundary.tsx` (class component with `getDerivedStateFromError`, `componentDidCatch` logging to `console.error`, a fallback with a "Try again" button that resets the state) and `src/components/CrashTestButton.tsx`, which sets a flag in a click handler and throws on the next render; tests cover normal rendering, a thrown non-`Error` value, the fallback with logging, and recovery.
- **Options considered:** one boundary around the whole `App` or boundaries around separate blocks; show `error.message` in the fallback or a general text; recover by resetting the boundary state or by reloading the page; throw in the click handler or during render; log to `console.error` or keep the console silent. Criteria: what keeps working for the user when one block fails; technical details in the UI; whether the component crashes again right after a reset; what an Error Boundary can catch; "the error is logged" (Feature 7) vs "the console stays clean" (Feature 3). Reading: React docs, catching rendering errors with an Error Boundary.
- **Decision & justification:** One boundary around the whole `App`: the app is small, any render error replaces the dashboard with the fallback, and boundaries around separate blocks would add code without benefit for the task; a general text in the fallback, so the user sees no technical details, the same as in the API client, while the error with its stack goes to the console through `componentDidCatch`; recovery by resetting the state re-renders the tree without reloading the page, saved cities come back from `localStorage` anyway, and the test button mounts again with `shouldThrow = false` so it does not crash at once; the error is thrown during render, because an Error Boundary catches only errors in rendering and lifecycle methods, not in event handlers, so the handler only sets `shouldThrow`; "the console stays clean" is about normal work of the app, `console.error` is written only when something really crashed or the user pressed the test button, and Feature 7 requires the error to be logged.
- **Concepts explained:** an Error Boundary does not catch errors in event handlers, async code or itself; in React 19 a caught error is also reported to the console by React, so development shows two entries for one error.
- **TODO:** remove `error.message` from the fallback and show a general text such as "Something went wrong. Try again."; store `hasError` instead of the error itself; in `ErrorBoundary.test.tsx` check the general text instead of "Test error thrown by" and "plain string"; place the boundary around `App` in `main.tsx` or `App.tsx`.

## 2026-12-14 - Error Boundary: generic fallback

- **Did:** the boundary state is `hasError` instead of the error; `getDerivedStateFromError` just returns `{ hasError: true }`; the fallback shows "Something went wrong." and "Please try again." without `error.message`; tests check the general text and that neither the thrown string nor the test error text is shown.
- **Options considered:** decided in "Error Boundary".
- **Decision & justification:** see that entry: the user sees no technical details, the error goes to the console through `componentDidCatch`.
- **Concepts explained:** a negative assertion (`not.toHaveTextContent`) proves that technical details do not leak into the UI.
- **TODO:** place the boundary around `App`.

## 2026-12-14 - Dashboard assembly

- **Did:** `src/components/WeatherDashboard.tsx` (header with the logo and the test error button, the search panel, the saved list; `isSaved` through `isSameLocation`, `saveResult` dispatches `added` with `createSavedLocation(result, crypto.randomUUID())`); `src/components/SearchResults.tsx` (idle hint, `Loader`, `ErrorMessage`, `WeatherCard` with a Save button that turns into a disabled "Saved"); `App.tsx` wraps `WeatherDashboard` in `ErrorBoundary`; styles in `src/index.css`, images and favicon in `public/`. The questions below were asked after the code was written.
- **Options considered:** state branches in a separate component or inside the dashboard; the Save button for an already saved city: disabled with "Saved", hidden, or active (the reducer ignores duplicates); which subtree the boundary wraps and what the user loses after "Try again"; where the id is created: in the handler or in the reducer; what to test in the new components and how to find elements. Review remark: the logo uses `BASE_URL`, while CSS and `index.html` use paths from the root.
- **Decision & justification:** `SearchResults` is separate because branching over four states is a task of its own, early returns read easier, and `WeatherDashboard` only assembles the parts and stays within the linter limit of 50 lines per function; the button is disabled with "Saved" so the user sees at once that the city is already in the list, a hidden button would shift the card and explain nothing, an active button that does nothing is confusing, and the reducer check stays as a second line of defence; the boundary wraps the whole `WeatherDashboard` so any render error replaces the whole interface instead of leaving it half broken, after "Try again" the search result, the typed text and the chosen units are lost, saved cities stay because the dashboard mounts again and `useReducer` reads them from `localStorage`; the id is created in the handler because the reducer must be pure, in StrictMode React calls it twice in development and a random id inside would differ, and `createSavedLocation` takes the id as a parameter so it is easy to test; paths: Vite adds `base` to `public` paths in CSS and `index.html` at build time but does not touch strings in JSX, so only the logo needs `BASE_URL` (checked by the student with `base: './'`: `url(../alpine.svg)`, `./favicon.svg`); the commit stays as one, later commits will be smaller.
- **Concepts explained:** `max-lines-per-function` comes from the `pedantic` category of Oxlint and is a warning with a limit of 50; `crypto.randomUUID()` works only in a secure context (HTTPS or localhost).
- **TODO:** integration tests through `App` with a mocked network, elements found by roles and texts: idle text "Enter a city to see its current weather."; loading: status "Loading weather..." and a disabled "Searching..." button; success: article "Weather in Berlin" with the temperature; error: an alert with a clear text and no `console.error`; saving: "Save location", then a disabled "Saved" and the city in the list "Saved locations". Replace the template smoke test in `src/App.test.tsx`.

## 2026-12-15 - Dashboard integration tests

- **Did:** `src/App.test.tsx` replaces the template smoke test with integration tests through `App` and a mocked network: idle hint, loader on a pending answer and a disabled "Searching..." button, the card "Weather in Berlin", the request in the selected units, a human-readable error with no `console.error`, saving with a disabled "Saved" button, removing, restoring saved cities after a reload, writing changes to `localStorage`, an interrupted refetch that does not restart, corrupted storage data, and the boundary fallback with recovery; after review the save test was renamed to what it checks ("disables saving it again"), and the tests use the `user` returned by `searchFor` instead of a second `userEvent.setup()`.
- **Options considered:** decided in "Dashboard assembly" (integration tests through `App`, elements found by roles and texts).
- **Decision & justification:** see that entry; the review fixes followed the review remarks, no separate justification was asked.
- **Concepts explained:** a test name should promise only what its assertions check; a spy on `console.error` turns "the console stays clean" into an assertion.
- **TODO:** none for tests; coverage is 100% statements, functions and lines, 98.65% branches (the two remaining branches are defensive).

## 2026-12-15 - Hosting

- **Did:** design touches (a search icon in the Search button, the empty list text in bold, a new input placeholder). Checked the repository settings: Pages is on, the source is GitHub Actions, the site address is `https://denystoneone1.github.io/rs-react-setup/`. The student found `.github/workflows/pages.yml` on `main`: after a green CI run on a `functional-components_*` branch it builds the task with `--base=/rs-react-setup/functional-components/`, keeps the build of each task in its own subfolder of the `pages-builds` branch and publishes the whole site through GitHub Actions. The student first added a deploy job to `ci.yml` and `base: './'` to `vite.config.ts`, then removed both.
- **Options considered:** GitHub Pages, Netlify, Vercel. Criteria: whether `base` is needed in `vite.config.ts` (Pages serves the app from `/rs-react-setup/`, Netlify and Vercel from the domain root); how the app is built and published; which hosting is worth learning, since the next tasks need a deploy too. Then, since all tasks share one repository and one Pages site: each task in its own subfolder, another hosting for later tasks, or no deploy of the next task until the cross-check of the previous one ends.
- **Decision & justification:** GitHub Pages with each task in its own subfolder: everything stays on GitHub without a new service and account, the deploy runs only after all CI checks pass, the next task can be deployed at once without waiting for the end of the cross-check because task deadlines overlap, and the task 1 link does not change. The deploy is done by `pages.yml` from `main`, so the Pages source stays GitHub Actions, `ci.yml` gets no deploy job, and the `main`-only rule of the `github-pages` environment does not block it, because `workflow_run` runs from the default branch. `base` is not set in `vite.config.ts`, because `--base` on the command line overrides the config.
- **Concepts explained:** a `workflow_run` workflow runs from the default branch, not from the branch that triggered it; command line options of `vite build` override `vite.config.ts` (checked: with `--base=/rs-react-setup/functional-components/` all paths in `index.html` and CSS start with it); my first answer about two deploy obstacles was wrong, because I had not read `main` before giving it.
- **TODO:** push the branch and check that CI and `pages.yml` pass and the site opens at `https://denystoneone1.github.io/rs-react-setup/functional-components/`.

## 2026-12-15 - Design touches

- **Did:** a search icon in the Search button (`aria-hidden`, so the button name stays "Search"), the first sentence of the empty saved list text in bold, the input placeholder "Enter a city name".
- **Options considered:** none; a visual change without a decision point.
- **Decision & justification:** not a decision point.
- **Concepts explained:** an icon with `aria-hidden` does not change the accessible name of the button.
- **TODO:** none.

## 2026-12-15 - Log corrections

- **Did:** the student read the log and found open TODOs that are already done and wording that does not match the code; this entry closes and corrects them, the earlier entries stay as written.
  - "Open-Meteo client: errors are thrown": the TODO about checking `controller.signal.aborted` before `isAbortError` is done; the check lives in `settleRequest` in `src/api/openMeteo.ts`, which both hooks use.
  - "Test strategy": the TODO about testing `formatTime` together with `WeatherCard` is done; `WeatherCard.test.tsx` checks "Updated at 09:05".
  - "Error Boundary" and "Error Boundary: generic fallback": the boundary is not around the whole `App` but inside `App`, around `WeatherDashboard`; this is the placement decided in "Dashboard assembly".
  - "Hosting": the design touches listed there are not part of hosting; they are recorded in "Design touches".
- **Options considered:** rewrite the old entries in place, or add a correction entry and keep the old entries as they were at the time.
- **Decision & justification:** a correction entry, because the log must show what was true at each moment instead of being adjusted afterwards.
- **Concepts explained:** none.
- **TODO:** none.

## 2026-12-15 - Deploy and pull request

- **Did:** pushed `functional-components_denystoneone1`; CI (`check`) passed, `pages.yml` built and published the task, the site opens at `https://denystoneone1.github.io/rs-react-setup/functional-components/` (search works, the console is clean, favicon and background images load); opened PR #1 into `functional-components` with the task link, a screenshot, the deploy link, dates and a self-assessment of 100 / 100; after review the Penalties section lists every penalty from `docs/TASK.md` with a checkbox, as the PR template asks. This closes the TODO of "Hosting".
- **Options considered:** none; no decision point.
- **Decision & justification:** not a decision point; the self-assessment is the student's.
- **Concepts explained:** after the deadline nothing is pushed to the branch, otherwise the right to appeal is lost.
- **TODO:** submit the PR link in RS App before the deadline.
