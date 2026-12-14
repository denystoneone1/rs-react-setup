import type { Dispatch } from 'react';
import { useSavedLocationFetch } from '../hooks/useSavedLocationFetch';
import type { SavedLocationsAction } from '../state/savedLocations';
import type { SavedLocation } from '../types';
import { describeWeatherCode, formatTemperature, formatTime } from '../utils/weather';
import { ErrorMessage } from './ErrorMessage';
import { Loader } from './Loader';

interface SavedLocationItemProps {
  location: SavedLocation;
  dispatch: Dispatch<SavedLocationsAction>;
}

export function SavedLocationItem({ location, dispatch }: SavedLocationItemProps) {
  useSavedLocationFetch(location, dispatch);

  const { id, name, units, weather, status, error } = location;
  const label = `${name} (${units === 'metric' ? '°C' : '°F'})`;

  return (
    <li className="saved-item" aria-label={label}>
      <div className="saved-item__info">
        <h3 className="saved-item__title">
          {name}
          <span className="saved-item__units">{units}</span>
        </h3>
        {weather ? (
          <>
            <p className="saved-item__weather">
              <strong>{formatTemperature(weather.tempC, units)}</strong>{' '}
              {describeWeatherCode(weather.code)}
            </p>
            <p className="saved-item__meta">Updated at {formatTime(weather.fetchedAt)}</p>
          </>
        ) : (
          <p className="saved-item__meta">No weather data yet.</p>
        )}
        {status === 'loading' && <Loader label="Updating..." />}
        {status === 'error' && error && <ErrorMessage message={error} />}
      </div>
      <div className="saved-item__actions">
        <button
          type="button"
          className="button button--small"
          aria-label={`Refetch ${label}`}
          disabled={status === 'loading'}
          onClick={() => dispatch({ type: 'refetchRequested', id })}
        >
          Refetch
        </button>
        <button
          type="button"
          className="button button--small button--danger"
          aria-label={`Remove ${label}`}
          onClick={() => dispatch({ type: 'removed', id })}
        >
          Remove
        </button>
      </div>
    </li>
  );
}
