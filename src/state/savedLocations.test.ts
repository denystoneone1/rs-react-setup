import { describe, expect, it } from 'vitest';
import {
  createSavedLocation,
  hydrateSavedLocations,
  isSavedLocationList,
  savedLocationsReducer,
} from './savedLocations';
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

describe('saved location helpers', () => {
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

  it('resets interrupted loading items to idle after a reload', () => {
    const [loading, success] = hydrateSavedLocations([
      makeLocation({ status: 'loading' }),
      makeLocation({ id: 'paris' }),
    ]);

    expect(loading.status).toBe('idle');
    expect(success.status).toBe('success');
  });

  it('validates stored data', () => {
    expect(isSavedLocationList([makeLocation(), makeLocation({ weather: undefined })])).toBe(true);
    expect(isSavedLocationList([makeLocation({ error: 'Failed', status: 'error' })])).toBe(true);
    expect(isSavedLocationList({})).toBe(false);
    expect(isSavedLocationList([{ ...makeLocation(), units: 'kelvin' }])).toBe(false);
    expect(isSavedLocationList([{ ...makeLocation(), status: 'done' }])).toBe(false);
    expect(isSavedLocationList([{ ...makeLocation(), weather: { tempC: '20' } }])).toBe(false);
    expect(isSavedLocationList([null])).toBe(false);
  });
});
