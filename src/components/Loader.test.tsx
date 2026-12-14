import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Loader } from './Loader';

describe('Loader', () => {
  it('announces the label as a status', () => {
    render(<Loader label="Loading weather..." />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading weather...');
  });
});
