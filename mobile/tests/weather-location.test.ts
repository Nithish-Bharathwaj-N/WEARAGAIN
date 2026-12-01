import { afterEach, expect, it, vi } from 'vitest';
import { fetchWeatherData } from '../src/lib/weather';

afterEach(() => vi.unstubAllGlobals());

it('stops when a named city cannot be resolved', async () => {
  const fetch = vi.fn().mockResolvedValue({ok: true, json: async () => ({results: []})});
  vi.stubGlobal('fetch', fetch);
  const result = await fetchWeatherData(undefined, undefined, 'Chennai');
  expect(result.weather_description).toBe('Forecast unavailable');
  expect(fetch).toHaveBeenCalledTimes(1);
});
