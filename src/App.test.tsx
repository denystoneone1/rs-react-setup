import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { SAVED_LOCATIONS_KEY } from './state/savedLocationsStorage';
import { makeLocation } from './test/fixtures';
import { deferred } from './test/deferred';
import {
  forecastResponse,
  geocodingResponse,
  jsonResponse,
  mockFetch,
  mockWeatherApi,
} from './test/fetchMock';

async function searchFor(city: string, units: 'metric' | 'imperial' = 'metric') {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole('combobox', { name: 'Units' }), units);
  await user.type(screen.getByRole('searchbox', { name: 'City' }), city);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  return user;
}

describe('App search flow', () => {
  it('shows a loader and then the current weather', async () => {
    const forecast = deferred<Response>();
    mockFetch((url) =>
      url.includes('geocoding') ? jsonResponse(geocodingResponse) : forecast.promise,
    );
    render(<App />);

    expect(screen.getByText('Enter a city to see its current weather.')).toBeInTheDocument();
    await searchFor('Berlin');

    expect(screen.getByRole('status')).toHaveTextContent('Loading weather...');
    expect(screen.getByRole('button', { name: 'Searching...' })).toBeDisabled();
    await act(async () => {
      forecast.resolve(jsonResponse(forecastResponse(21, 0)));
      await forecast.promise;
    });
    const card = await screen.findByRole('article', { name: 'Weather in Berlin' });
    expect(card).toHaveTextContent('21°C');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('fetches in the selected units', async () => {
    const fetchMock = mockWeatherApi(50, 0);
    render(<App />);

    await searchFor('Berlin', 'imperial');

    expect(await screen.findByText('50°F')).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[1][0])).toContain('temperature_unit=fahrenheit');
  });

  it('shows a human-readable error and keeps the console clean', async () => {
    const consoleError = vi.spyOn(console, 'error');
    mockFetch(() => jsonResponse({ error: true }, 503));
    render(<App />);

    await searchFor('Berlin');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The weather service is unavailable right now (error 503). Please try again later.',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe('App saved locations', () => {
  it('saves the current result and prevents duplicates', async () => {
    mockWeatherApi(21, 0);
    render(<App />);

    expect(screen.getByText(/No saved locations yet/u)).toBeInTheDocument();
    await searchFor('Berlin');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Save location' }));

    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
    const list = screen.getByRole('list', { name: 'Saved locations' });
    expect(list).toHaveTextContent('Berlin');
    expect(list).toHaveTextContent('21°C');
  });

  it('removes a saved location', async () => {
    mockWeatherApi(21, 0);
    render(<App />);

    await searchFor('Berlin');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Save location' }));
    await user.click(screen.getByRole('button', { name: 'Remove Berlin (°C)' }));

    expect(screen.getByText(/No saved locations yet/u)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save location' })).toBeEnabled();
  });
});

describe('App persistence', () => {
  it('restores saved locations after a reload', async () => {
    mockWeatherApi(21, 0);
    const { unmount } = render(<App />);

    await searchFor('Berlin');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Save location' }));
    unmount();
    render(<App />);

    const list = screen.getByRole('list', { name: 'Saved locations' });
    expect(list).toHaveTextContent('Berlin');
    expect(list).toHaveTextContent('21°C');
  });

  it('writes every change to localStorage', async () => {
    localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify([makeLocation()]));
    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Remove Berlin (°C)' }));

    expect(JSON.parse(localStorage.getItem(SAVED_LOCATIONS_KEY) ?? 'null')).toEqual([]);
  });

  it('does not restart an interrupted refetch after a reload', () => {
    const fetchMock = mockWeatherApi();
    localStorage.setItem(
      SAVED_LOCATIONS_KEY,
      JSON.stringify([makeLocation({ status: 'loading' })]),
    );

    render(<App />);

    expect(screen.getByRole('button', { name: 'Refetch Berlin (°C)' })).toBeEnabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ignores corrupted storage data', () => {
    localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify([{ name: 42 }]));

    render(<App />);

    expect(screen.getByText(/No saved locations yet/u)).toBeInTheDocument();
  });
});

describe('App error boundary', () => {
  it('replaces the dashboard with a fallback and restores it with saved data', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify([makeLocation()]));
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Throw test error' }));

    expect(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox', { name: 'City' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('searchbox', { name: 'City' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Saved locations' })).toHaveTextContent('Berlin');
  });
});
