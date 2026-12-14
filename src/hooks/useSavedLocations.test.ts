import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSavedLocations } from './useSavedLocations';
import { SAVED_LOCATIONS_KEY } from '../state/savedLocationsStorage';
import { makeLocation } from '../test/fixtures';

function storeRaw(value: string) {
  localStorage.setItem(SAVED_LOCATIONS_KEY, value);
}

describe('useSavedLocations: start', () => {
  it('starts with an empty list when nothing is stored', () => {
    const { result } = renderHook(() => useSavedLocations());

    expect(result.current.locations).toEqual([]);
  });

  it('restores stored locations and resets interrupted loading to idle', () => {
    storeRaw(JSON.stringify([makeLocation({ status: 'loading' })]));

    const { result } = renderHook(() => useSavedLocations());

    expect(result.current.locations).toEqual([makeLocation({ status: 'idle' })]);
  });

  it('starts with an empty list when stored data is broken or foreign', () => {
    storeRaw('{not json');
    expect(renderHook(() => useSavedLocations()).result.current.locations).toEqual([]);

    storeRaw(JSON.stringify([{ name: 42 }]));
    expect(renderHook(() => useSavedLocations()).result.current.locations).toEqual([]);
  });
});

describe('useSavedLocations: changes', () => {
  it('persists every change', () => {
    const { result } = renderHook(() => useSavedLocations());

    act(() => result.current.dispatch({ type: 'added', location: makeLocation() }));

    expect(result.current.locations).toEqual([makeLocation()]);
    expect(JSON.parse(localStorage.getItem(SAVED_LOCATIONS_KEY) ?? 'null')).toEqual([
      makeLocation(),
    ]);
  });
});
