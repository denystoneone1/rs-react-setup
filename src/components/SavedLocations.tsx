import type { Dispatch } from 'react';
import type { SavedLocationsAction } from '../state/savedLocations';
import type { SavedLocation } from '../types';
import { SavedLocationItem } from './SavedLocationItem';

interface SavedLocationsProps {
  locations: SavedLocation[];
  dispatch: Dispatch<SavedLocationsAction>;
}

export function SavedLocations({ locations, dispatch }: SavedLocationsProps) {
  if (locations.length === 0) {
    return (
      <p className="hint">
        <strong>No saved locations yet.</strong> Search for a city and save it.
      </p>
    );
  }

  return (
    <ul className="saved-list" aria-label="Saved locations">
      {locations.map((location) => (
        <SavedLocationItem key={location.id} location={location} dispatch={dispatch} />
      ))}
    </ul>
  );
}
