import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeatherCard } from './WeatherCard';

const weather = { tempC: 10, code: 61, fetchedAt: new Date(2026, 11, 12, 9, 5).getTime() };

describe('WeatherCard', () => {
  it('shows the city, temperature, conditions and update time', () => {
    render(<WeatherCard name="Berlin" country="Germany" units="metric" weather={weather} />);

    const card = screen.getByRole('article', { name: 'Weather in Berlin' });
    expect(card).toHaveTextContent('Berlin');
    expect(card).toHaveTextContent('Germany');
    expect(card).toHaveTextContent('10°C');
    expect(card).toHaveTextContent('Light rain');
    expect(card).toHaveTextContent('Updated at 09:05');
  });

  it('omits the country line when the country is unknown', () => {
    render(<WeatherCard name="Berlin" units="metric" weather={weather} />);

    expect(screen.getByRole('heading', { name: 'Berlin' }).nextElementSibling).toBeNull();
  });

  it('shows the temperature in imperial units', () => {
    render(<WeatherCard name="Berlin" units="imperial" weather={weather} />);

    expect(screen.getByText('50°F')).toBeInTheDocument();
  });

  it('renders the provided actions', () => {
    render(
      <WeatherCard name="Berlin" units="metric" weather={weather}>
        <button type="button">Save</button>
      </WeatherCard>,
    );

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
