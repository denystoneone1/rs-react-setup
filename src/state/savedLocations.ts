import type { SavedLocation, Status, Units, WeatherResult, WeatherSnapshot } from '../types';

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

export const SAVED_LOCATIONS_KEY = 'weather-dashboard:saved-locations';

const STATUSES: Status[] = ['idle', 'loading', 'success', 'error'];

export function isSameLocation(a: LocationKey, b: LocationKey): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude && a.units === b.units;
}

function updateItem(
  state: SavedLocation[],
  id: string,
  update: (item: SavedLocation) => SavedLocation,
): SavedLocation[] {
  return state.map((item) => (item.id === id ? update(item) : item));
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
      return updateItem(state, action.id, (item) => ({
        ...item,
        status: 'success',
        weather: action.weather,
        error: undefined,
      }));
    case 'fetchFailed':
      return updateItem(state, action.id, (item) => ({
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

export function hydrateSavedLocations(stored: SavedLocation[]): SavedLocation[] {
  return stored.map((item) => (item.status === 'loading' ? { ...item, status: 'idle' } : item));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWeatherSnapshot(value: unknown): value is WeatherSnapshot {
  return (
    isRecord(value) &&
    typeof value.tempC === 'number' &&
    typeof value.code === 'number' &&
    typeof value.fetchedAt === 'number'
  );
}

export function isSavedLocation(value: unknown): value is SavedLocation {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    (value.units === 'metric' || value.units === 'imperial') &&
    STATUSES.some((status) => status === value.status) &&
    (value.weather === undefined || isWeatherSnapshot(value.weather)) &&
    (value.error === undefined || typeof value.error === 'string')
  );
}

export function isSavedLocationList(value: unknown): value is SavedLocation[] {
  return Array.isArray(value) && value.every((item) => isSavedLocation(item));
}
