import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useWeatherSearch } from './useWeatherSearch';
import {
  forecastResponse,
  geocodingResponse,
  jsonResponse,
  mockFetch,
  mockWeatherApi,
} from '../test/fetchMock';
import { deferred } from '../test/deferred';

describe('useWeatherSearch: results', () => {
  it('starts idle and moves through loading to success', async () => {
    mockWeatherApi(12, 3);
    const { result } = renderHook(() => useWeatherSearch());

    expect(result.current.state.status).toBe('idle');

    act(() => result.current.search('Berlin', 'metric'));
    expect(result.current.state.status).toBe('loading');

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(result.current.state).toMatchObject({
      result: { location: { name: 'Berlin' }, units: 'metric', weather: { tempC: 12, code: 3 } },
    });
  });

  it('exposes a readable error message on failure', async () => {
    mockFetch(() => jsonResponse({}));
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search('Nowhere', 'metric'));

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({
      status: 'error',
      error: 'City "Nowhere" was not found. Check the spelling and try again.',
    });
  });
});

describe('useWeatherSearch: requests', () => {
  it('ignores a stale response from a previous search', async () => {
    const slowGeocoding = deferred<Response>();
    mockFetch((url) => {
      if (url.includes('name=Slow')) {
        return slowGeocoding.promise;
      }
      return url.includes('geocoding')
        ? jsonResponse({ results: [{ name: 'Fast', latitude: 1, longitude: 1 }] })
        : jsonResponse(forecastResponse(30));
    });
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search('Slow', 'metric'));
    act(() => result.current.search('Fast', 'metric'));
    await waitFor(() => expect(result.current.state.status).toBe('success'));

    await act(async () => {
      slowGeocoding.resolve(jsonResponse(geocodingResponse));
      await slowGeocoding.promise;
    });

    expect(result.current.state).toMatchObject({ result: { location: { name: 'Fast' } } });
  });

  it('aborts the request on unmount', () => {
    const fetchMock = mockFetch(() => new Promise<Response>(() => {}));
    const { result, unmount } = renderHook(() => useWeatherSearch());

    act(() => result.current.search('Berlin', 'metric'));
    const signal = fetchMock.mock.calls[0][1]?.signal;
    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('runs a new request when the same city is searched again', async () => {
    const fetchMock = mockWeatherApi();
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search('Berlin', 'metric'));
    await waitFor(() => expect(result.current.state.status).toBe('success'));
    act(() => result.current.search('Berlin', 'metric'));
    await waitFor(() => expect(result.current.state.status).toBe('success'));

    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
