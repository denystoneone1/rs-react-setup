import { describe, expect, it } from 'vitest';
import { isUnits } from './isUnits';

describe('isUnits', () => {
  it('accepts metric and imperial only', () => {
    expect(isUnits('metric')).toBe(true);
    expect(isUnits('imperial')).toBe(true);
    expect(isUnits('kelvin')).toBe(false);
    expect(isUnits(null)).toBe(false);
  });
});
