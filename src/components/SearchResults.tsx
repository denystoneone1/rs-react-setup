import { ErrorMessage } from './ErrorMessage';
import { Loader } from './Loader';
import { WeatherCard } from './WeatherCard';
import type { WeatherSearchState } from '../hooks/useWeatherSearch';
import type { WeatherResult } from '../types';

interface SearchResultsProps {
  state: WeatherSearchState;
  isSaved: (result: WeatherResult) => boolean;
  onSave: (result: WeatherResult) => void;
}

export function SearchResults({ state, isSaved, onSave }: SearchResultsProps) {
  if (state.status === 'idle') {
    return <p className="hint">Enter a city to see its current weather.</p>;
  }
  if (state.status === 'loading') {
    return <Loader label="Loading weather..." />;
  }
  if (state.status === 'error') {
    return <ErrorMessage message={state.error} />;
  }

  const { result } = state;
  const saved = isSaved(result);

  return (
    <WeatherCard
      name={result.location.name}
      country={result.location.country}
      units={result.units}
      weather={result.weather}
    >
      <button
        type="button"
        className="button button--primary"
        disabled={saved}
        onClick={() => onSave(result)}
      >
        {saved ? 'Saved' : 'Save location'}
      </button>
    </WeatherCard>
  );
}
