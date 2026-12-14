import { describe, expect, it, vi } from 'vitest';
import {
  fetchCurrentWeather,
  findCity,
  getErrorMessage,
  isAbortError,
  searchCityWeather,
  settleRequest,
  WeatherApiError,
} from './openMeteo';
import {
  forecastResponse,
  geocodingResponse,
  jsonResponse,
  mockFetch,
  mockWeatherApi,
} from '../test/fetchMock';

describe('findCity', () => {
  it('returns the first matching city', async () => {
    const fetchMock = mockFetch(() => jsonResponse(geocodingResponse));

    await expect(findCity('Berlin')).resolves.toEqual({
      name: 'Berlin',
      country: 'Germany',
      latitude: 52.52,
      longitude: 13.41,
    });
    expect(fetchMock.mock.calls[0][0]).toContain('name=Berlin');
  });

  it('throws a readable error when the city is not found', async () => {
    mockFetch(() => jsonResponse({ generationtime_ms: 0.1 }));

    await expect(findCity('Qwzxqq')).rejects.toThrow(
      'City "Qwzxqq" was not found. Check the spelling and try again.',
    );
  });

  it('throws a readable error when the first result is broken', async () => {
    mockFetch(() => jsonResponse({ results: [{ name: 'Berlin' }] }));

    await expect(findCity('Berlin')).rejects.toThrow('returned unexpected data');
  });
});

describe('request errors', () => {
  it('throws a readable error when the network fails', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));

    await expect(findCity('Berlin')).rejects.toThrow('Could not reach the weather service');
  });

  it('throws a readable error on a server error', async () => {
    mockFetch(() => jsonResponse({ reason: 'boom' }, 500));

    await expect(findCity('Berlin')).rejects.toThrow('unavailable right now (error 500)');
  });

  it('throws a readable error when the body is not json', async () => {
    mockFetch(() => new Response('<html>', { status: 200 }));

    await expect(findCity('Berlin')).rejects.toThrow('returned unexpected data');
  });

  it('rethrows abort errors untouched', async () => {
    const abortError = new DOMException('Aborted', 'AbortError');
    mockFetch(() => Promise.reject(abortError));

    await expect(findCity('Berlin')).rejects.toBe(abortError);
  });
});

describe('fetchCurrentWeather', () => {
  it('requests celsius for metric units', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    const fetchMock = mockFetch(() => jsonResponse(forecastResponse(21.5, 3)));

    await expect(fetchCurrentWeather({ latitude: 1, longitude: 2 }, 'metric')).resolves.toEqual({
      tempC: 21.5,
      code: 3,
      fetchedAt: 1000,
    });
    expect(fetchMock.mock.calls[0][0]).toContain('temperature_unit=celsius');
  });

  it('requests fahrenheit for imperial units and stores celsius', async () => {
    const fetchMock = mockFetch(() => jsonResponse(forecastResponse(50, 0)));

    const weather = await fetchCurrentWeather({ latitude: 1, longitude: 2 }, 'imperial');

    expect(weather.tempC).toBe(10);
    expect(fetchMock.mock.calls[0][0]).toContain('temperature_unit=fahrenheit');
  });

  it('throws a readable error on incomplete data', async () => {
    mockFetch(() => jsonResponse({ current: { temperature_2m: 'warm' } }));

    await expect(fetchCurrentWeather({ latitude: 1, longitude: 2 }, 'metric')).rejects.toThrow(
      WeatherApiError,
    );
  });
});

describe('searchCityWeather', () => {
  it('combines geocoding and forecast results', async () => {
    mockWeatherApi(18, 61);

    const result = await searchCityWeather('Berlin', 'metric');

    expect(result.location.name).toBe('Berlin');
    expect(result.units).toBe('metric');
    expect(result.weather).toMatchObject({ tempC: 18, code: 61 });
  });
});

describe('error helpers', () => {
  it('detects abort errors', () => {
    expect(isAbortError(new DOMException('Aborted', 'AbortError'))).toBe(true);
    expect(isAbortError(new Error('other'))).toBe(false);
    expect(isAbortError('AbortError')).toBe(false);
  });

  it('returns api messages and hides unexpected ones', () => {
    expect(getErrorMessage(new WeatherApiError('Readable'))).toBe('Readable');
    expect(getErrorMessage(new Error('internal stack'))).toBe(
      'Something went wrong while loading the weather. Please try again.',
    );
  });
});

describe('settleRequest', () => {
  it('passes the value or a readable error message', async () => {
    const onSuccess = vi.fn<(value: number) => void>();
    const onError = vi.fn<(message: string) => void>();
    const { signal } = new AbortController();

    await settleRequest(Promise.resolve(7), signal, onSuccess, onError);
    await settleRequest(
      Promise.reject(new WeatherApiError('Readable')),
      signal,
      onSuccess,
      onError,
    );

    expect(onSuccess).toHaveBeenCalledWith(7);
    expect(onError).toHaveBeenCalledWith('Readable');
  });

  it('ignores the outcome after the request was aborted', async () => {
    const onSuccess = vi.fn<(value: number) => void>();
    const onError = vi.fn<(message: string) => void>();
    const controller = new AbortController();
    controller.abort();

    await settleRequest(Promise.resolve(7), controller.signal, onSuccess, onError);
    await settleRequest(Promise.reject(new Error('late')), controller.signal, onSuccess, onError);

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores an abort error', async () => {
    const onError = vi.fn<(message: string) => void>();
    const abortError = new DOMException('Aborted', 'AbortError');

    await settleRequest(Promise.reject(abortError), new AbortController().signal, vi.fn(), onError);

    expect(onError).not.toHaveBeenCalled();
  });
});
