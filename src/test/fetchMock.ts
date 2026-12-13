import { vi } from 'vitest';

export const geocodingResponse = {
  results: [{ id: 1, name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.41 }],
};

export const forecastResponse = (temperature = 20, code = 0) => ({
  current: { time: '2026-12-12T14:00', temperature_2m: temperature, weather_code: code },
});

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>((input) => Promise.resolve(handler(String(input))));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function mockWeatherApi(temperature = 20, code = 0) {
  return mockFetch((url) =>
    url.includes('geocoding')
      ? jsonResponse(geocodingResponse)
      : jsonResponse(forecastResponse(temperature, code)),
  );
}
