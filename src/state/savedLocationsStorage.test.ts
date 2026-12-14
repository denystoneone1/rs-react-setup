import { describe, expect, it } from 'vitest';
import { hydrateSavedLocations, isSavedLocationList } from './savedLocationsStorage';
import { makeLocation } from '../test/fixtures';

describe('saved locations storage', () => {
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
