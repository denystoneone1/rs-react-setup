import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readStorage, useLocalStorage } from './useLocalStorage';

const isNumberList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'number');

describe('readStorage', () => {
  it('returns the fallback when nothing is stored', () => {
    expect(readStorage('key', [1], isNumberList)).toEqual([1]);
  });

  it('returns a valid stored value', () => {
    localStorage.setItem('key', JSON.stringify([7, 8]));

    expect(readStorage('key', [1], isNumberList)).toEqual([7, 8]);
  });

  it('returns the fallback for broken json', () => {
    localStorage.setItem('key', '{not json');

    expect(readStorage('key', [1], isNumberList)).toEqual([1]);
  });

  it('returns the fallback when stored data has the wrong shape', () => {
    localStorage.setItem('key', JSON.stringify({ hacked: true }));

    expect(readStorage('key', [1], isNumberList)).toEqual([1]);
  });

  it('returns the fallback when storage is not accessible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(readStorage('key', [1], isNumberList)).toEqual([1]);
  });
});

describe('useLocalStorage', () => {
  it('writes the current value and every new one', () => {
    const { rerender } = renderHook(({ value }) => useLocalStorage('key', value), {
      initialProps: { value: [1] },
    });
    expect(localStorage.getItem('key')).toBe('[1]');

    rerender({ value: [1, 2] });

    expect(localStorage.getItem('key')).toBe('[1,2]');
  });

  it('keeps working when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const { rerender } = renderHook(({ value }) => useLocalStorage('key', value), {
      initialProps: { value: 1 },
    });

    expect(() => rerender({ value: 2 })).not.toThrow();
  });

  it('rethrows a value that cannot be serialized', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useLocalStorage('key', BigInt(1)))).toThrow(TypeError);
  });
});
