import { getStateName, joinLabel, searchPlaces } from './places.js';

// OpenWeather only finds complete names, so matches while typing come from
// Open-Meteo. It is free for non-commercial use and needs no key.
const URL_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const MOST = 6;
const MOST_REMEMBERED = 500;
const remembered = new Map();

// For comparing: no accents, capitals or periods, and Saint is the same as St.
const fold = (text) =>
  (text ?? '').normalize('NFD').replace(/[\p{M}.]/gu, '').toLowerCase().replace(/^saint(?= |$)/, 'st');

const search = async (name) => {
  const query = new URLSearchParams({ name, count: 30, language: 'en', format: 'json' });
  const response = await fetch(`${URL_BASE}?${query}`, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error(`Place suggestions failed: ${response.status}`);
  return (await response.json()).results ?? [];
};

const find = async (text) => {
  const [city, region] = text.split(',').map((part) => part.trim());
  const [, rest] = city.match(/^(?:st\.?|saint)\s+(.+)$/i) ?? [];
  // Places are listed under one spelling or the other, so ask for both.
  const results = rest
    ? (await Promise.all([search(`St ${rest}`), search(`Saint ${rest}`), search(`St. ${rest}`)]))
        .flat()
        .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))
    : await search(city);

  // "Portland, OR", "Portland, Ore" and "London, uk" all narrow the list.
  const wanted = region && [fold(region), fold(getStateName(region))].filter(Boolean);
  const isWanted = ({ admin1, country, country_code: code }) =>
    !wanted?.length ||
    wanted.some((part) => fold(admin1).startsWith(part) || fold(country).startsWith(part) || fold(code) === part) ||
    (fold(region) === 'uk' && code === 'GB') ||
    (fold(region) === 'usa' && code === 'US');

  const fits = results.filter(
    (result) => /^PPL/.test(result.feature_code) && result.country && isWanted(result)
  );
  // Looser matches, such as other spellings, only when nothing starts this way.
  const close = fits.filter(({ name }) => fold(name).startsWith(fold(city)));
  const towns = close.length > 0 ? close : fits;
  // Tiny hamlets have no known population. Show them only if little else fits.
  const known = towns.filter(({ population }) => population > 0);
  const places = new Map();
  (known.length > 0 ? known : towns).forEach(({ name, admin1, country, latitude, longitude, country_code: code }) => {
    const label = joinLabel(name, admin1, country, code);
    if (!places.has(label)) {
      places.set(label, {
        name, label, latitude: Number(latitude.toFixed(4)), longitude: Number(longitude.toFixed(4)),
      });
    }
  });
  return [...places.values()].slice(0, MOST);
};

export const suggestPlaces = async (text) => {
  const query = text.trim();
  if (/^\d/.test(query)) return /^\d{5}(-\d{4})?$/.test(query) ? searchPlaces(query) : [];
  if (query.split(',')[0].trim().length < 2) return [];

  const key = fold(query);
  if (remembered.has(key)) return remembered.get(key);
  let places;
  try {
    places = await find(query);
    // "Berkeley CA", without the comma
    const [, city, state] = query.match(/^(.+)\s+([a-z]{2})$/i) ?? [];
    if (places.length === 0 && state && getStateName(state)) places = await find(`${city}, ${state}`);
  } catch (error) {
    console.error(error);
    return searchPlaces(query);
  }
  if (remembered.size >= MOST_REMEMBERED) remembered.delete(remembered.keys().next().value);
  remembered.set(key, places);
  return places;
};
