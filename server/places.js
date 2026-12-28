import { openWeather } from './openWeather.js';

const US_STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

const COUNTRY_ALIASES = { uk: 'GB', usa: 'US' };

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

const getStateCode = (text) => {
  const lower = text.toLowerCase();
  return Object.keys(US_STATES).find(
    (code) => code.toLowerCase() === lower || US_STATES[code].toLowerCase() === lower
  );
};

export const getStateName = (text) => US_STATES[getStateCode(text)];

// "Dubai, Dubai, United Arab Emirates" says it twice; "New York, New York" is
// how Americans write it.
export const joinLabel = (name, region, country, countryCode) =>
  [name, region !== name || countryCode === 'US' ? region : null, country].filter(Boolean).join(', ');

const toPlace = ({ name, state, country, lat, lon }) => ({
  name,
  label: joinLabel(name, state, countryNames.of(country), country),
  latitude: Number(lat.toFixed(4)),
  longitude: Number(lon.toFixed(4)),
});

const findByName = (q) => openWeather('/geo/1.0/direct', { q, limit: 5 });

export const searchPlaces = async (text) => {
  const zip = text.trim().match(/^(\d{5})(-\d{4})?$/);
  if (zip) {
    const result = await openWeather('/geo/1.0/zip', { zip: `${zip[1]},US` });
    return result ? [toPlace(result)] : [];
  }

  const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return [];

  // OpenWeather reads "Berkeley, CA" as Canada and finds nothing for
  // "Portland, OR", so try the US state first. The comma is optional.
  const [, city, state] =
    parts.length === 1 ? parts[0].match(/^(.+)\s+([a-z]{2})$/i) ?? [] : [null, ...parts];
  const stateCode = parts.length <= 2 && state && getStateCode(state);
  let results = stateCode ? await findByName(`${city},${stateCode},US`) : [];

  if (!results?.length) {
    const region = parts[1] && (COUNTRY_ALIASES[parts[1].toLowerCase()] ?? parts[1]);
    results = (await findByName([parts[0], region, ...parts.slice(2)].filter(Boolean).join(','))) ?? [];
    if (region) {
      // OpenWeather ignores regions it does not recognize; keep the ones that fit.
      const fits = results.filter(({ state, country }) =>
        [state, country, countryNames.of(country)].some(
          (name) => name?.toLowerCase() === region.toLowerCase()
        )
      );
      if (fits.length > 0) results = fits;
    }
  }

  // The same city can come back more than once.
  const places = new Map();
  results.map(toPlace).forEach((place) => {
    if (!places.has(place.label)) places.set(place.label, place);
  });
  return [...places.values()];
};

export const nameCoordinates = async (lat, lon) => {
  const [result] = (await openWeather('/geo/1.0/reverse', { lat, lon, limit: 1 })) ?? [];
  return result ? toPlace({ ...result, lat, lon }) : null;
};
