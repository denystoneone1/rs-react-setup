import { useEffect } from 'react';

type Validator<T> = (value: unknown) => value is T;

export function readStorage<T>(key: string, fallback: T, isValid: Validator<T>): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function useLocalStorage<T>(key: string, value: T): void {
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      if (!(error instanceof DOMException)) {
        throw error;
      }
    }
  }, [key, value]);
}
