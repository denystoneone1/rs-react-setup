import type { SavedLocation, WeatherResult } from '../types';

export const weatherResult: WeatherResult = {
  location: { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.41 },
  units: 'metric',
  weather: { tempC: 20, code: 0, fetchedAt: Date.UTC(2026, 11, 12, 12, 0) },
};

export function makeLocation(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return {
    id: 'berlin',
    name: 'Berlin',
    latitude: 52.52,
    longitude: 13.41,
    units: 'metric',
    weather: { tempC: 20, code: 0, fetchedAt: Date.UTC(2026, 11, 12, 12, 0) },
    status: 'success',
    ...overrides,
  };
}
