import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SavedLocations } from './SavedLocations';
import { savedLocationsReducer } from '../state/savedLocations';
import type { SavedLocation } from '../types';
import { deferred } from '../test/deferred';
import { forecastResponse, jsonResponse, mockFetch } from '../test/fetchMock';
import { makeLocation } from '../test/fixtures';

function Harness({ initial }: { initial: SavedLocation[] }) {
  const [locations, dispatch] = useReducer(savedLocationsReducer, initial);
  return <SavedLocations locations={locations} dispatch={dispatch} />;
}

describe('SavedLocations: list', () => {
  it('shows an empty state', () => {
    render(<Harness initial={[]} />);

    expect(screen.getByText(/No saved locations yet/u)).toBeInTheDocument();
  });

  it('renders saved locations as a list', () => {
    render(
      <Harness
        initial={[
          makeLocation(),
          makeLocation({ id: 'paris', name: 'Paris', units: 'imperial', weather: undefined }),
        ]}
      />,
    );

    const items = within(screen.getByRole('list', { name: 'Saved locations' })).getAllByRole(
      'listitem',
    );
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('20°C');
    expect(items[0]).toHaveTextContent('Clear sky');
    expect(items[1]).toHaveTextContent('No weather data yet.');
  });

  it('removes an item', async () => {
    const user = userEvent.setup();
    render(<Harness initial={[makeLocation()]} />);

    await user.click(screen.getByRole('button', { name: 'Remove Berlin (°C)' }));

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('aborts the pending refetch when the item is removed', async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetch(() => new Promise<Response>(() => {}));
    render(<Harness initial={[makeLocation()]} />);

    await user.click(screen.getByRole('button', { name: 'Refetch Berlin (°C)' }));
    const signal = fetchMock.mock.calls[0][1]?.signal;
    await user.click(screen.getByRole('button', { name: 'Remove Berlin (°C)' }));

    expect(signal?.aborted).toBe(true);
  });
});

describe('SavedLocations: refetch', () => {
  it('refetches a single item with its own units', async () => {
    const user = userEvent.setup();
    const response = deferred<Response>();
    const fetchMock = mockFetch(() => response.promise);
    render(<Harness initial={[makeLocation({ units: 'imperial' })]} />);

    await user.click(screen.getByRole('button', { name: 'Refetch Berlin (°F)' }));

    expect(screen.getByRole('status')).toHaveTextContent('Updating...');
    expect(screen.getByRole('button', { name: 'Refetch Berlin (°F)' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('temperature_unit=fahrenheit');

    await act(async () => {
      response.resolve(jsonResponse(forecastResponse(86, 3)));
      await response.promise;
    });

    expect(screen.getByRole('listitem')).toHaveTextContent('86°F');
    expect(screen.getByRole('listitem')).toHaveTextContent('Overcast');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows a readable error and keeps the cached weather when refetch fails', async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, 'error');
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    render(<Harness initial={[makeLocation()]} />);

    await user.click(screen.getByRole('button', { name: 'Refetch Berlin (°C)' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not reach the weather service',
    );
    expect(screen.getByRole('listitem')).toHaveTextContent('20°C');
    expect(consoleError).not.toHaveBeenCalled();
  });
});
