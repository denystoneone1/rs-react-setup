import type { SavedLocation, Status, WeatherSnapshot } from '../types';
import { isRecord } from '../utils/isRecord';
import { isUnits } from '../utils/isUnits';

export const SAVED_LOCATIONS_KEY = 'weather-dashboard:saved-locations';

const STATUSES: Status[] = ['idle', 'loading', 'success', 'error'];

export function hydrateSavedLocations(stored: SavedLocation[]): SavedLocation[] {
  return stored.map((item) => (item.status === 'loading' ? { ...item, status: 'idle' } : item));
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
    isUnits(value.units) &&
    STATUSES.some((status) => status === value.status) &&
    (value.weather === undefined || isWeatherSnapshot(value.weather)) &&
    (value.error === undefined || typeof value.error === 'string')
  );
}

export function isSavedLocationList(value: unknown): value is SavedLocation[] {
  return Array.isArray(value) && value.every((item) => isSavedLocation(item));
}
