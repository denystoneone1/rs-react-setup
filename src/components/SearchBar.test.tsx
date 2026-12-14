import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchBar } from './SearchBar';

type OnSearch = ComponentProps<typeof SearchBar>['onSearch'];

describe('SearchBar: submit', () => {
  it('submits the trimmed city with metric units by default', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn<OnSearch>();
    render(<SearchBar isLoading={false} onSearch={onSearch} />);

    await user.type(screen.getByRole('searchbox', { name: 'City' }), '  Berlin ');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith('Berlin', 'metric');
  });

  it('submits with the selected units when Enter is pressed', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn<OnSearch>();
    render(<SearchBar isLoading={false} onSearch={onSearch} />);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Units' }), 'imperial');
    await user.type(screen.getByRole('searchbox', { name: 'City' }), 'Paris{Enter}');

    expect(onSearch).toHaveBeenCalledWith('Paris', 'imperial');
  });

  it('shows a validation message instead of searching for an empty city', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn<OnSearch>();
    render(<SearchBar isLoading={false} onSearch={onSearch} />);

    await user.type(screen.getByRole('searchbox', { name: 'City' }), '   ');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a city name.');
    expect(screen.getByRole('searchbox', { name: 'City' })).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('SearchBar: loading', () => {
  it('disables the button while loading', () => {
    render(<SearchBar isLoading onSearch={vi.fn<OnSearch>()} />);

    expect(screen.getByRole('button', { name: 'Searching...' })).toBeDisabled();
  });
});
