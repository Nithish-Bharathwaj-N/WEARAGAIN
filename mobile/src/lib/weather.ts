import { ENV } from '../config/env';
import { WeatherData } from '../types/database';

export function interpretWeatherCode(code: number): { description: string; isRainy: boolean; isSnowy: boolean } {
  // WMO Weather interpretation codes
  if (code === 0) return { description: 'Clear sky', isRainy: false, isSnowy: false };
  if (code === 1 || code === 2) return { description: 'Mainly clear', isRainy: false, isSnowy: false };
  if (code === 3) return { description: 'Overcast', isRainy: false, isSnowy: false };
  if (code >= 45 && code <= 48) return { description: 'Foggy', isRainy: false, isSnowy: false };
  if (code >= 51 && code <= 55) return { description: 'Drizzle', isRainy: true, isSnowy: false };
  if (code >= 61 && code <= 65) return { description: 'Rain', isRainy: true, isSnowy: false };
  if (code >= 71 && code <= 77) return { description: 'Snow fall', isRainy: false, isSnowy: true };
  if (code >= 80 && code <= 82) return { description: 'Rain showers', isRainy: true, isSnowy: false };
  if (code >= 95) return { description: 'Thunderstorm', isRainy: true, isSnowy: false };
  return { description: 'Partly cloudy', isRainy: false, isSnowy: false };
}

export async function fetchWeatherData(
  latitude?: number,
  longitude?: number,
  locationName?: string,
  unit: 'celsius' | 'fahrenheit' = 'celsius'
): Promise<WeatherData> {
  try {
    let queryLat = latitude ?? 11.0102;
    let queryLon = longitude ?? 76.9701;
    let resolvedName = locationName || '';

    if (resolvedName && (latitude == null || longitude == null)) {
      const city = resolvedName.split(',')[0].trim();
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
        { signal: AbortSignal.timeout(3000) }
      );
      if (!response.ok) throw new Error('City lookup failed');
      const place = (await response.json()).results?.[0];
      if (!Number.isFinite(place?.latitude) || !Number.isFinite(place?.longitude)) throw new Error('City unavailable');
      queryLat = place.latitude;
      queryLon = place.longitude;
    }

    if (!resolvedName) {
      resolvedName = 'Local';
    }

    const tempParam = unit === 'fahrenheit' ? '&temperature_unit=fahrenheit' : '';
    const url = `${ENV.OPEN_METEO_BASE_URL}?latitude=${queryLat}&longitude=${queryLon}&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto${tempParam}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.statusText}`);

    const data = await res.json();
    const currentTemp = Math.round(data.current?.temperature_2m ?? 27);
    const apparentTemp = Math.round(data.current?.apparent_temperature ?? currentTemp);
    const code = data.current?.weather_code ?? 1;
    const { description, isRainy } = interpretWeatherCode(code);

    const isHot = unit === 'celsius' ? currentTemp >= 24 : currentTemp >= 75;
    const isCold = unit === 'celsius' ? currentTemp <= 14 : currentTemp <= 57;

    const forecast = (data.daily?.time || []).slice(0, 7).map((date: string, idx: number) => ({
      date,
      temp_max: Math.round(data.daily?.temperature_2m_max?.[idx] ?? currentTemp + 2),
      temp_min: Math.round(data.daily?.temperature_2m_min?.[idx] ?? currentTemp - 4),
      precipitation_prob: data.daily?.precipitation_probability_max?.[idx] ?? 10,
      weather_code: data.daily?.weather_code?.[idx] ?? 1,
    }));

    return {
      current_temperature: currentTemp,
      apparent_temperature: apparentTemp,
      weather_code: code,
      weather_description: description,
      is_rainy: isRainy,
      is_cold: isCold,
      is_hot: isHot,
      temperature_unit: unit,
      location_name: resolvedName,
      forecast,
    };
  } catch (error) {
    // Robust graceful fallback
    return {
      current_temperature: unit === 'fahrenheit' ? 66 : 19,
      apparent_temperature: unit === 'fahrenheit' ? 66 : 19,
      weather_code: 1,
      weather_description: 'Forecast unavailable',
      is_rainy: false,
      is_cold: false,
      is_hot: false,
      temperature_unit: unit,
      location_name: locationName || 'Local',
      forecast: [],
    };
  }
}
