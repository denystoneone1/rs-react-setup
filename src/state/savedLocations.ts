import type { SavedLocation, Units, WeatherResult, WeatherSnapshot } from '../types';

export type SavedLocationsAction =
  | { type: 'added'; location: SavedLocation }
  | { type: 'removed'; id: string }
  | { type: 'refetchRequested'; id: string }
  | { type: 'fetchSucceeded'; id: string; weather: WeatherSnapshot }
  | { type: 'fetchFailed'; id: string; error: string };

interface LocationKey {
  latitude: number;
  longitude: number;
  units: Units;
}

export function isSameLocation(a: LocationKey, b: LocationKey): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude && a.units === b.units;
}

function updateItem(
  state: SavedLocation[],
  id: string,
  update: (item: SavedLocation) => SavedLocation,
): SavedLocation[] {
  if (!state.some((item) => item.id === id)) {
    return state;
  }
  return state.map((item) => (item.id === id ? update(item) : item));
}

function finishFetch(
  state: SavedLocation[],
  id: string,
  update: (item: SavedLocation) => SavedLocation,
): SavedLocation[] {
  const target = state.find((item) => item.id === id);
  if (target?.status !== 'loading') {
    return state;
  }
  return updateItem(state, id, update);
}

export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'added':
      if (state.some((item) => isSameLocation(item, action.location))) {
        return state;
      }
      return [...state, action.location];
    case 'removed':
      return state.filter((item) => item.id !== action.id);
    case 'refetchRequested':
      return updateItem(state, action.id, (item) => ({
        ...item,
        status: 'loading',
        error: undefined,
      }));
    case 'fetchSucceeded':
      return finishFetch(state, action.id, (item) => ({
        ...item,
        status: 'success',
        weather: action.weather,
        error: undefined,
      }));
    case 'fetchFailed':
      return finishFetch(state, action.id, (item) => ({
        ...item,
        status: 'error',
        error: action.error,
      }));
  }
}

export function createSavedLocation(result: WeatherResult, id: string): SavedLocation {
  return {
    id,
    name: result.location.name,
    latitude: result.location.latitude,
    longitude: result.location.longitude,
    units: result.units,
    weather: result.weather,
    status: 'success',
  };
}
