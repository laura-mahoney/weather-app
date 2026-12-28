import { getStateName, joinLabel } from '../../shared/places';

// Free for non-commercial use, with no key: https://open-meteo.com/en/docs/geocoding-api
// Asked from the visitor's browser, like the weather in forecast.js.
const URL_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const MOST = 6;
const MOST_REMEMBERED = 500;
const remembered = new Map();

// For comparing: no accents, capitals or periods, and Saint is the same as St.
const fold = (text) =>
  (text ?? '').normalize('NFD').replace(/[\p{M}.]/gu, '').toLowerCase().replace(/^saint(?= |$)/, 'st');

const search = async (name, options) => {
  const query = new URLSearchParams({ name, count: 30, language: 'en', format: 'json', ...options });
  const response = await fetch(`${URL_BASE}?${query}`, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error(`Place suggestions failed: ${response.status}`);
  return (await response.json()).results ?? [];
};

const toPlace = ({ name, admin1, country, country_code: code, latitude, longitude }) => ({
  name,
  label: joinLabel(name, admin1, country, code),
  latitude: Number(latitude.toFixed(4)),
  longitude: Number(longitude.toFixed(4)),
});

const findZip = async (zip) =>
  (await search(zip, { countryCode: 'US' }))
    .filter(({ postcodes, country }) => country && postcodes?.includes(zip))
    .slice(0, 1)
    .map(toPlace);

const find = async (text) => {
  const [city, region] = text.split(',').map((part) => part.trim());
  const [, rest] = city.match(/^(?:st\.?|saint)\s+(.+)$/i) ?? [];
  // Places are listed under one spelling or the other, so ask for both.
  const results = rest
    ? (await Promise.all([search(`St ${rest}`), search(`Saint ${rest}`), search(`St. ${rest}`)]))
        .flat()
        .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))
    : await search(city, region && { count: 100 });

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
  (known.length > 0 ? known : towns).map(toPlace).forEach((place) => {
    if (!places.has(place.label)) places.set(place.label, place);
  });
  return [...places.values()].slice(0, MOST);
};

export const suggestPlaces = async (text) => {
  const query = text.trim();
  const [, zip] = query.match(/^(\d{5})(?:-\d{4})?$/) ?? [];
  if (/^\d/.test(query) && !zip) return [];
  if (query.split(',')[0].trim().length < 2) return [];

  const key = fold(query);
  if (remembered.has(key)) return remembered.get(key);
  let places;
  try {
    places = zip ? await findZip(zip) : await find(query);
    // "Berkeley CA", without the comma
    const [, city, state] = query.match(/^(.+)\s+([a-z]{2})$/i) ?? [];
    if (places.length === 0 && state && getStateName(state)) places = await find(`${city}, ${state}`);
  } catch (error) {
    console.error(error);
    throw new Error('Place search is not responding. Try again in a moment.');
  }
  if (remembered.size >= MOST_REMEMBERED) remembered.delete(remembered.keys().next().value);
  remembered.set(key, places);
  return places;
};
