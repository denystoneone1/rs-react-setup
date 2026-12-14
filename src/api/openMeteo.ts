import type { Coordinates, GeoLocation, Units, WeatherResult, WeatherSnapshot } from '../types';
import { isRecord } from '../utils/isRecord';
import { fahrenheitToCelsius } from '../utils/weather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const NETWORK_ERROR =
  'Could not reach the weather service. Check your internet connection and try again.';
const INVALID_RESPONSE_ERROR = 'The weather service returned unexpected data. Please try again.';
const UNKNOWN_ERROR = 'Something went wrong while loading the weather. Please try again.';

export class WeatherApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherApiError';
  }
}

export function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

export function getErrorMessage(error: unknown): string {
  return error instanceof WeatherApiError ? error.message : UNKNOWN_ERROR;
}

export function settleRequest<T>(
  request: Promise<T>,
  signal: AbortSignal,
  onSuccess: (value: T) => void,
  onError: (message: string) => void,
): Promise<void> {
  return request.then(
    (value) => {
      if (!signal.aborted) {
        onSuccess(value);
      }
    },
    (error: unknown) => {
      if (signal.aborted || isAbortError(error)) {
        return;
      }
      onError(getErrorMessage(error));
    },
  );
}

async function requestJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new WeatherApiError(NETWORK_ERROR);
  }

  if (!response.ok) {
    throw new WeatherApiError(
      `The weather service is unavailable right now (error ${response.status}). Please try again later.`,
    );
  }

  try {
    return await response.json();
  } catch {
    throw new WeatherApiError(INVALID_RESPONSE_ERROR);
  }
}

export async function findCity(name: string, signal?: AbortSignal): Promise<GeoLocation> {
  const params = new URLSearchParams({ name, count: '1', language: 'en', format: 'json' });
  const data = await requestJson(`${GEOCODING_URL}?${params.toString()}`, signal);
  const results: unknown[] = isRecord(data) && Array.isArray(data.results) ? data.results : [];

  if (results.length === 0) {
    throw new WeatherApiError(`City "${name}" was not found. Check the spelling and try again.`);
  }

  const first = results[0];
  if (
    !isRecord(first) ||
    typeof first.name !== 'string' ||
    typeof first.latitude !== 'number' ||
    typeof first.longitude !== 'number'
  ) {
    throw new WeatherApiError(INVALID_RESPONSE_ERROR);
  }

  return {
    name: first.name,
    country: typeof first.country === 'string' ? first.country : undefined,
    latitude: first.latitude,
    longitude: first.longitude,
  };
}

export async function fetchCurrentWeather(
  { latitude, longitude }: Coordinates,
  units: Units,
  signal?: AbortSignal,
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code',
    temperature_unit: units === 'imperial' ? 'fahrenheit' : 'celsius',
  });
  const data = await requestJson(`${FORECAST_URL}?${params.toString()}`, signal);
  const current = isRecord(data) ? data.current : null;

  if (
    !isRecord(current) ||
    typeof current.temperature_2m !== 'number' ||
    typeof current.weather_code !== 'number'
  ) {
    throw new WeatherApiError(INVALID_RESPONSE_ERROR);
  }

  const temperature = current.temperature_2m;
  return {
    tempC: units === 'imperial' ? fahrenheitToCelsius(temperature) : temperature,
    code: current.weather_code,
    fetchedAt: Date.now(),
  };
}

export async function searchCityWeather(
  city: string,
  units: Units,
  signal?: AbortSignal,
): Promise<WeatherResult> {
  const location = await findCity(city, signal);
  const weather = await fetchCurrentWeather(location, units, signal);
  return { location, units, weather };
}
