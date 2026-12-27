import { openWeather } from './openWeather.js';
import { UserError } from './errors.js';

// Groups OpenWeather's condition codes into the scenes the page can draw:
// https://openweathermap.org/weather-conditions
const getCondition = (weather) => {
  const ids = weather.map(({ id }) => id);
  const has = (from, to) => ids.some((id) => id >= from && id <= to);
  if (has(200, 299)) {
    // 210 to 221 are storms without rain, unless rain is reported alongside.
    return has(200, 209) || has(230, 239) || has(300, 599) ? 'thunder-rain' : 'thunder';
  }
  if (has(600, 699)) return 'snow';
  if (has(500, 599)) return 'rain';
  if (has(300, 399)) return 'drizzle';
  if (has(800, 800)) return 'clear';
  if (has(801, 802)) return 'partly-cloudy';
  return 'cloudy';
};

const toReading = ({ dt, main, weather, wind, pop }) => ({
  time: dt,
  temp: main.temp,
  feelsLike: main.feels_like,
  condition: getCondition(weather),
  description: weather[0].description,
  isNight: weather[0].icon.endsWith('n'),
  wind: wind.speed,
  rainChance: pop === undefined ? null : Math.round(pop * 100),
});

// Just the current reading, for the row of saved places.
export const getCurrent = async (lat, lon) => {
  const current = await openWeather('/data/2.5/weather', { lat, lon, units: 'imperial' });
  if (!current) throw new UserError(404, 'No weather found for that spot.');
  return toReading(current);
};

// The current reading, then one every three hours for five days.
export const getForecast = async (lat, lon) => {
  const params = { lat, lon, units: 'imperial' };
  const [current, forecast] = await Promise.all([
    openWeather('/data/2.5/weather', params),
    openWeather('/data/2.5/forecast', params),
  ]);
  if (!current || !forecast) throw new UserError(404, 'No weather found for that spot.');
  return {
    name: current.name,
    timezone: forecast.city.timezone,
    readings: [
      toReading(current),
      ...forecast.list.map(toReading).filter(({ time }) => time > current.dt),
    ],
  };
};
