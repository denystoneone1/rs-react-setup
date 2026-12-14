import { useEffect } from 'react';
import type { Dispatch } from 'react';
import { fetchCurrentWeather, settleRequest } from '../api/openMeteo';
import type { SavedLocationsAction } from '../state/savedLocations';
import type { SavedLocation } from '../types';

export function useSavedLocationFetch(
  location: SavedLocation,
  dispatch: Dispatch<SavedLocationsAction>,
) {
  const { id, latitude, longitude, units, status } = location;

  useEffect(() => {
    if (status !== 'loading') {
      return;
    }
    const controller = new AbortController();

    void settleRequest(
      fetchCurrentWeather({ latitude, longitude }, units, controller.signal),
      controller.signal,
      (weather) => dispatch({ type: 'fetchSucceeded', id, weather }),
      (error) => dispatch({ type: 'fetchFailed', id, error }),
    );

    return () => controller.abort();
  }, [id, latitude, longitude, units, status, dispatch]);
}
