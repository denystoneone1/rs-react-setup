import { useEffect } from 'react';
import type { Dispatch } from 'react';
import { fetchCurrentWeather, getErrorMessage, isAbortError } from '../api/openMeteo';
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

    fetchCurrentWeather({ latitude, longitude }, units, controller.signal).then(
      (weather) => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'fetchSucceeded', id, weather });
        }
      },
      (error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) {
          return;
        }
        dispatch({ type: 'fetchFailed', id, error: getErrorMessage(error) });
      },
    );

    return () => controller.abort();
  }, [id, latitude, longitude, units, status, dispatch]);
}
