import { CrashTestButton } from './CrashTestButton';
import { SavedLocations } from './SavedLocations';
import { SearchBar } from './SearchBar';
import { SearchResults } from './SearchResults';
import { useSavedLocations } from '../hooks/useSavedLocations';
import { useWeatherSearch } from '../hooks/useWeatherSearch';
import { createSavedLocation, isSameLocation } from '../state/savedLocations';
import type { WeatherResult } from '../types';

function DashboardHeader() {
  return (
    <header className="app__header">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="44" />
        Weather
      </div>
      <CrashTestButton />
    </header>
  );
}

export function WeatherDashboard() {
  const { state, search } = useWeatherSearch();
  const { locations, dispatch } = useSavedLocations();

  const isSaved = (result: WeatherResult) =>
    locations.some((item) => isSameLocation(item, { ...result.location, units: result.units }));

  function saveResult(result: WeatherResult) {
    dispatch({ type: 'added', location: createSavedLocation(result, crypto.randomUUID()) });
  }

  return (
    <div className="app">
      <DashboardHeader />
      <main className="app__main">
        <section className="panel" aria-labelledby="search-title">
          <h1 className="app__title">Weather dashboard</h1>
          <p className="app__subtitle">Check the current weather and keep your favourite places.</p>
          <h2 id="search-title" className="panel__title">
            Search
          </h2>
          <SearchBar isLoading={state.status === 'loading'} onSearch={search} />
          <div className="results">
            <SearchResults state={state} isSaved={isSaved} onSave={saveResult} />
          </div>
        </section>
        <section className="panel" aria-labelledby="saved-title">
          <h2 id="saved-title" className="panel__title">
            <svg
              aria-hidden="true"
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2364e8"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <path d="M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-4z" />
            </svg>
            Saved locations
          </h2>
          <SavedLocations locations={locations} dispatch={dispatch} />
        </section>
      </main>
    </div>
  );
}
