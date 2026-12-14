import { useReducer } from 'react';
import { readStorage, useLocalStorage } from './useLocalStorage';
import { savedLocationsReducer } from '../state/savedLocations';
import {
  hydrateSavedLocations,
  isSavedLocationList,
  SAVED_LOCATIONS_KEY,
} from '../state/savedLocationsStorage';
import type { SavedLocation } from '../types';

const NO_LOCATIONS: SavedLocation[] = [];

function loadSavedLocations(): SavedLocation[] {
  return hydrateSavedLocations(readStorage(SAVED_LOCATIONS_KEY, NO_LOCATIONS, isSavedLocationList));
}

export function useSavedLocations() {
  const [locations, dispatch] = useReducer(savedLocationsReducer, undefined, loadSavedLocations);
  useLocalStorage(SAVED_LOCATIONS_KEY, locations);
  return { locations, dispatch };
}
