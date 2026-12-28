import { UserError } from './errors.js';

// Free for non-commercial use, with no key: https://open-meteo.com/en/docs
const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const FIELDS = 'temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,precipitation';
const FRESH_FOR = 5 * 60 * 1000;
const MOST_REMEMBERED = 500;
const remembered = new Map();

// The scenes the page can draw, for each code Open-Meteo sends.
const WEATHER = {
  0: ['clear', 'clear sky'],
  1: ['clear', 'mostly clear'],
  2: ['partly-cloudy', 'partly cloudy'],
  3: ['cloudy', 'overcast'],
  45: ['cloudy', 'fog'],
  48: ['cloudy', 'freezing fog'],
  51: ['drizzle', 'light drizzle'],
  53: ['drizzle', 'drizzle'],
  55: ['drizzle', 'heavy drizzle'],
  56: ['drizzle', 'light freezing drizzle'],
  57: ['drizzle', 'freezing drizzle'],
  61: ['rain', 'light rain'],
  63: ['rain', 'rain'],
  65: ['rain', 'heavy rain'],
  66: ['rain', 'light freezing rain'],
  67: ['rain', 'freezing rain'],
  71: ['snow', 'light snow'],
  73: ['snow', 'snow'],
  75: ['snow', 'heavy snow'],
  77: ['snow', 'snow grains'],
  80: ['rain', 'light showers'],
  81: ['rain', 'showers'],
  82: ['rain', 'heavy showers'],
  85: ['snow', 'light snow showers'],
  86: ['snow', 'snow showers'],
  95: ['thunder-rain', 'thunderstorm'],
  96: ['thunder-rain', 'thunderstorm with hail'],
  99: ['thunder-rain', 'thunderstorm with heavy hail'],
};

const toReading = (data) => {
  const [condition, description] = WEATHER[data.weather_code] ?? ['cloudy', 'cloudy'];
  return {
    time: data.time,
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
    throw new UserError(502, 'The weather service is not responding. Try again in a moment.');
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
