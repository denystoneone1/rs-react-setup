# Decision log — Weather Dashboard (Task 1)

## 2026-12-13 - Test setup on top of the template

- **Did:** added a global `afterEach` in `vitest.setup.ts` that clears `localStorage`, restores spies and unstubs globals after each test.
- **Options considered:** cleanup inside every test file or one global setup file; `vi.resetAllMocks()` or `vi.restoreAllMocks()`; explicit `cleanup()` or the automatic cleanup of React Testing Library.
- **Decision & justification:** One global setup file, so every test starts with empty `localStorage` and the real `fetch`, and a new test file cannot forget the cleanup; `restoreAllMocks`, because `resetAllMocks` leaves the spy on the object and restore puts the original method back; no explicit `cleanup()`, because with `globals: true` React Testing Library unmounts after each test by itself.
- **Concepts explained:** test isolation (one test must not see data left by another); reset vs restore for `vi.spyOn` spies; how React Testing Library detects a global `afterEach` and cleans up automatically.
- **TODO:** none.
