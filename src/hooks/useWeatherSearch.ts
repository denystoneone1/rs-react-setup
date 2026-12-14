import { useCallback, useEffect, useState } from 'react';
import { searchCityWeather, settleRequest } from '../api/openMeteo';
import type { Units, WeatherResult } from '../types';

interface SearchRequest {
  id: number;
  city: string;
  units: Units;
}

type Outcome =
  | { requestId: number; status: 'success'; result: WeatherResult }
  | { requestId: number; status: 'error'; error: string };

export type WeatherSearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: WeatherResult }
  | { status: 'error'; error: string };

export function useWeatherSearch() {
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    if (!request) {
      return;
    }
    const controller = new AbortController();

    void settleRequest(
      searchCityWeather(request.city, request.units, controller.signal),
      controller.signal,
      (result) => setOutcome({ requestId: request.id, status: 'success', result }),
      (error) => setOutcome({ requestId: request.id, status: 'error', error }),
    );

    return () => controller.abort();
  }, [request]);

  const search = useCallback((city: string, units: Units) => {
    setRequest((previous) => ({ id: (previous?.id ?? 0) + 1, city, units }));
  }, []);

  let state: WeatherSearchState = { status: 'idle' };
  if (request && outcome?.requestId !== request.id) {
    state = { status: 'loading' };
  } else if (outcome?.status === 'success') {
    state = { status: 'success', result: outcome.result };
  } else if (outcome?.status === 'error') {
    state = { status: 'error', error: outcome.error };
  }

  return { state, search };
}
