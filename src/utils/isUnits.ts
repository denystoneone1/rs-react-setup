import type { Units } from '../types';

export function isUnits(value: unknown): value is Units {
  return value === 'metric' || value === 'imperial';
}
