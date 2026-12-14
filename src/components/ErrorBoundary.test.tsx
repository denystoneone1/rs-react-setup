import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CrashTestButton } from './CrashTestButton';
import { ErrorBoundary } from './ErrorBoundary';

function silenceConsoleError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

function Thrower({ value }: { value: unknown }): never {
  throw value;
}

describe('ErrorBoundary: rendering', () => {
  it('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('All good')).toBeInTheDocument();
  });

  it('shows the fallback for non-error values thrown by children', () => {
    silenceConsoleError();

    render(
      <ErrorBoundary>
        <Thrower value="plain string" />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('plain string');
  });
});

describe('ErrorBoundary: crash and recovery', () => {
  it('shows the fallback and logs the error when a child throws', async () => {
    const consoleError = silenceConsoleError();
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <CrashTestButton />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Throw test error' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Test error thrown by');
    expect(consoleError).toHaveBeenCalledWith(
      'ErrorBoundary caught an error:',
      expect.any(Error),
      expect.any(String),
    );
  });

  it('recovers after "Try again"', async () => {
    silenceConsoleError();
    const user = userEvent.setup();
    render(
      <ErrorBoundary>
        <CrashTestButton />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Throw test error' }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Throw test error' })).toBeInTheDocument();
  });
});
