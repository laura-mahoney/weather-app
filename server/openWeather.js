import { env } from './env.js';
import { UserError } from './errors.js';

// Returns null when OpenWeather has no match.
export const openWeather = async (path, params) => {
  const key = env('OPENWEATHER_API_KEY');
  if (!key) throw new UserError(503, 'The weather key is missing. Add OPENWEATHER_API_KEY to .env.');

  const query = new URLSearchParams({ ...params, appid: key });
  const response = await fetch(`https://api.openweathermap.org${path}?${query}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) return null;
  if (response.status === 401) {
    throw new UserError(503, 'The weather service did not accept the key. Check OPENWEATHER_API_KEY in .env.');
  }
  if (!response.ok) throw new UserError(502, 'The weather service is not responding. Try again in a moment.');
  return response.json();
};
