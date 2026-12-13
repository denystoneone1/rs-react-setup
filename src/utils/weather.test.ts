import { describe, expect, it } from 'vitest';
import {
  celsiusToFahrenheit,
  describeWeatherCode,
  fahrenheitToCelsius,
  formatTemperature,
} from './weather';

describe('weather utils', () => {
  it('describes known and unknown weather codes', () => {
    expect(describeWeatherCode(0)).toBe('Clear sky');
    expect(describeWeatherCode(95)).toBe('Thunderstorm');
    expect(describeWeatherCode(1234)).toBe('Unknown conditions');
  });

  it('converts between celsius and fahrenheit', () => {
    expect(fahrenheitToCelsius(212)).toBe(100);
    expect(fahrenheitToCelsius(36.7)).toBeCloseTo(2.61, 2);
    expect(celsiusToFahrenheit(0)).toBe(32);
  });

  it('formats temperature in the requested units', () => {
    expect(formatTemperature(21.6, 'metric')).toBe('22°C');
    expect(formatTemperature(10, 'imperial')).toBe('50°F');
  });

  it('shows the same whole fahrenheit degrees as the api returned', () => {
    for (let tenths = -400; tenths <= 1200; tenths += 1) {
      const fahrenheit = tenths / 10;
      expect(formatTemperature(fahrenheitToCelsius(fahrenheit), 'imperial')).toBe(
        `${Math.round(fahrenheit)}°F`,
      );
    }
  });
});
