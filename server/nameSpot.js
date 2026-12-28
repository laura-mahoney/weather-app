import { env } from './env.js';
import { joinLabel } from '../shared/places.js';

// Names a spot on the map with OpenStreetMap's free service. Its rules: at most
// one lookup a second for the whole site, remember answers, say which app is
// asking, and credit OpenStreetMap on the page.
// https://operations.osmfoundation.org/policies/nominatim/
const URL_BASE = 'https://nominatim.openstreetmap.org/reverse';
const GAP = 1100;
const MOST_WAITING = 5;
const MOST_REMEMBERED = 1000;
const remembered = new Map();
let waiting = 0;
let lastTurn = Promise.resolve();

const takeTurn = () => {
  const turn = lastTurn;
  lastTurn = turn.then(() => new Promise((resolve) => setTimeout(resolve, GAP)));
  return turn;
};

const lookUp = async (lat, lon) => {
  const query = new URLSearchParams({ lat, lon, format: 'jsonv2', zoom: 10, 'accept-language': 'en' });
  const response = await fetch(`${URL_BASE}?${query}`, {
    headers: { 'User-Agent': env('PLACE_NAMES_USER_AGENT') || 'personal-weather-site/1.0' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);
  const { address } = await response.json();
  if (!address) return null; // Out at sea
  const name =
    address.city ?? address.town ?? address.village ?? address.municipality ?? address.county ?? address.state ?? address.country;
  if (!name) return null;
  const region = name === address.state || name === address.country ? null : address.state;
  const country = name === address.country ? null : address.country;
  return { name, label: joinLabel(name, region, country, address.country_code?.toUpperCase()) };
};

// Returns null when the spot has no name, or the service is busy or down.
export const nameSpot = async (latitude, longitude) => {
  // About a kilometer: enough for a town, and more private.
  const spot = [latitude.toFixed(2), longitude.toFixed(2)];
  const key = spot.join();
  if (!remembered.has(key)) {
    if (waiting >= MOST_WAITING) return null;
    waiting += 1;
    try {
      await takeTurn();
      const found = remembered.get(key) ?? (await lookUp(...spot));
      if (remembered.size >= MOST_REMEMBERED) remembered.delete(remembered.keys().next().value);
      remembered.set(key, found);
    } catch (error) {
      console.error('Naming a spot failed:', error.message);
      return null;
    } finally {
      waiting -= 1;
    }
  }
  const found = remembered.get(key);
  return found && { ...found, latitude, longitude };
};
