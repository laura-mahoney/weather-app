import { WEATHER } from '../../shared/conditions';

// Free for non-commercial use, with no key: https://open-meteo.com/en/docs
// The free allowance is per internet address, so the visitor's browser asks
// rather than the server, whose address a host may share with many other apps.
const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const FIELDS = 'temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,precipitation';
const FRESH_FOR = 5 * 60 * 1000;
const MOST_REMEMBERED = 500;
const remembered = new Map();

const toReading = (data) => {
  const [condition, description] = WEATHER[data.weather_code] ?? ['cloudy', 'cloudy'];
  return {
    time: data.time,
    code: data.weather_code,
    temp: data.temperature_2m,
    feelsLike: data.apparent_temperature,
    // A storm that is not dropping any rain gets lightning alone.
    condition: data.weather_code === 95 && data.precipitation === 0 ? 'thunder' : condition,
    description,
    isNight: data.is_day === 0,
    wind: data.wind_speed_10m,
    rainChance: data.precipitation_probability ?? null,
  };
};

const fetchForecast = async (latitude, longitude) => {
  const query = new URLSearchParams({
    latitude,
    longitude,
    current: FIELDS,
    hourly: `${FIELDS},precipitation_probability`,
    forecast_days: 6,
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'auto',
    timeformat: 'unixtime',
  });
  let data;
  try {
    const response = await fetch(`${URL_BASE}?${query}`, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    data = await response.json();
  } catch (error) {
    console.error('Open-Meteo failed:', error.message);
    throw new Error('The weather service is not responding. Try again in a moment.');
  }
  const { current, hourly, utc_offset_seconds: timezone } = data;
  const hours = hourly.time.map((time, i) =>
    toReading(Object.fromEntries(Object.entries(hourly).map(([name, values]) => [name, values[i]])))
  );
  return {
    timezone,
    // The last hours of a forecast can be blank.
    readings: [toReading(current), ...hours.filter(({ time, temp }) => time > current.time && temp !== null)],
  };
};

// The current reading, then one every hour for at least five days. Remembered
// for a few minutes, by the kilometer, to stay well inside the free allowance.
export const getForecast = (latitude, longitude) => {
  const spot = [latitude.toFixed(2), longitude.toFixed(2)];
  const key = spot.join();
  const known = remembered.get(key);
  if (known && Date.now() - known.at < FRESH_FOR) return known.forecast;

  const forecast = fetchForecast(...spot);
  remembered.delete(key);
  if (remembered.size >= MOST_REMEMBERED) remembered.delete(remembered.keys().next().value);
  remembered.set(key, { at: Date.now(), forecast });
  forecast.catch(() => remembered.delete(key));
  return forecast;
};

// Just the current reading, for the row of saved places.
export const getCurrent = async (latitude, longitude) => (await getForecast(latitude, longitude)).readings[0];
