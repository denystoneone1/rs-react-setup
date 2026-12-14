import type { ReactNode } from 'react';
import type { Units, WeatherSnapshot } from '../types';
import { describeWeatherCode, formatTemperature, formatTime } from '../utils/weather';

interface WeatherCardProps {
  name: string;
  country?: string;
  units: Units;
  weather: WeatherSnapshot;
  children?: ReactNode;
}

export function WeatherCard({ name, country, units, weather, children }: WeatherCardProps) {
  return (
    <article className="weather-card" aria-label={`Weather in ${name}`}>
      <header className="weather-card__header">
        <h3 className="weather-card__title">{name}</h3>
        {country && <p className="weather-card__country">{country}</p>}
      </header>
      <p className="weather-card__temperature">{formatTemperature(weather.tempC, units)}</p>
      <p className="weather-card__description">{describeWeatherCode(weather.code)}</p>
      <p className="weather-card__meta">Updated at {formatTime(weather.fetchedAt)}</p>
      {children && <div className="weather-card__actions">{children}</div>}
    </article>
  );
}
