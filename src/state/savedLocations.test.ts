import { describe, expect, it } from 'vitest';
import { createSavedLocation, savedLocationsReducer } from './savedLocations';
import { makeLocation, weatherResult } from '../test/fixtures';

describe('savedLocationsReducer: collection', () => {
  it('adds a new location', () => {
    const location = makeLocation();

    expect(savedLocationsReducer([], { type: 'added', location })).toEqual([location]);
  });

  it('ignores a duplicate location with the same units', () => {
    const state = [makeLocation()];

    const next = savedLocationsReducer(state, {
      type: 'added',
      location: makeLocation({ id: 'other' }),
    });

    expect(next).toBe(state);
  });

  it('keeps the same city saved in different units as separate items', () => {
    const state = [makeLocation()];

    const next = savedLocationsReducer(state, {
      type: 'added',
      location: makeLocation({ id: 'berlin-f', units: 'imperial' }),
    });

    expect(next).toHaveLength(2);
  });

  it('removes a location by id', () => {
    const state = [makeLocation(), makeLocation({ id: 'paris', name: 'Paris', latitude: 48.85 })];

    expect(savedLocationsReducer(state, { type: 'removed', id: 'berlin' })).toEqual([state[1]]);
  });
});

describe('savedLocationsReducer: fetch lifecycle', () => {
  it('moves an item to loading and clears the previous error on refetch', () => {
    const state = [makeLocation({ status: 'error', error: 'Failed' })];

    const [item] = savedLocationsReducer(state, { type: 'refetchRequested', id: 'berlin' });

    expect(item.status).toBe('loading');
    expect(item.error).toBeUndefined();
    expect(item.weather).toEqual(state[0].weather);
  });

  it('stores fresh weather on success', () => {
    const weather = { tempC: 5, code: 3, fetchedAt: 42 };
    const state = [makeLocation({ status: 'loading' })];

    const [item] = savedLocationsReducer(state, { type: 'fetchSucceeded', id: 'berlin', weather });

    expect(item).toMatchObject({ status: 'success', weather });
  });

  it('keeps the cached weather and stores the error on failure', () => {
    const state = [makeLocation({ status: 'loading' })];

    const [item] = savedLocationsReducer(state, {
      type: 'fetchFailed',
      id: 'berlin',
      error: 'Network down',
    });

    expect(item).toMatchObject({ status: 'error', error: 'Network down' });
    expect(item.weather).toEqual(state[0].weather);
  });

  it('does not touch other items', () => {
    const paris = makeLocation({ id: 'paris', name: 'Paris' });
    const state = [makeLocation(), paris];

    const next = savedLocationsReducer(state, { type: 'refetchRequested', id: 'berlin' });

    expect(next[1]).toBe(paris);
    expect(state[0].status).toBe('success');
  });
});

describe('createSavedLocation', () => {
  it('creates a saved location from a search result', () => {
    expect(createSavedLocation(weatherResult, 'id-1')).toEqual({
      id: 'id-1',
      name: 'Berlin',
      latitude: 52.52,
      longitude: 13.41,
      units: 'metric',
      weather: weatherResult.weather,
      status: 'success',
    });
  });
});

describe('savedLocationsReducer: stale responses', () => {
  it('ignores a late success for an item that is not loading', () => {
    const state = [makeLocation({ status: 'success' })];

    const next = savedLocationsReducer(state, {
      type: 'fetchSucceeded',
      id: 'berlin',
      weather: { tempC: 5, code: 3, fetchedAt: 42 },
    });

    expect(next).toBe(state);
  });

  it('ignores a late failure for an item that is not loading', () => {
    const state = [makeLocation({ status: 'idle' })];

    const next = savedLocationsReducer(state, {
      type: 'fetchFailed',
      id: 'berlin',
      error: 'Network down',
    });

    expect(next).toBe(state);
  });

  it('ignores actions for an unknown id', () => {
    const state = [makeLocation()];

    expect(savedLocationsReducer(state, { type: 'refetchRequested', id: 'missing' })).toBe(state);
  });
});
