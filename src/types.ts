export type Units = 'metric' | 'imperial';

export type Status = 'idle' | 'loading' | 'success' | 'error';

export interface WeatherSnapshot {
  tempC: number;
  code: number;
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: WeatherSnapshot;
  status: Status;
  error?: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface GeoLocation extends Coordinates {
  name: string;
  country?: string;
}

export interface WeatherResult {
  location: GeoLocation;
  units: Units;
  weather: WeatherSnapshot;
}
