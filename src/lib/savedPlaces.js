// Saved places live in this browser only. Each one is
// { latitude, longitude, name, label?, nickname? }.
export const STORAGE_KEY = 'weather-wizard:saved-places';
export const MAX_PLACES = 6;

export const placeKey = ({ latitude, longitude }) => `${latitude},${longitude}`;
export const isSamePlace = (a, b) => placeKey(a) === placeKey(b);
export const placeTitle = ({ nickname, name }) => nickname?.trim() || name || 'Saved place';

export const loadPlaces = () => {
  try {
    const places = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return places
      .filter((place) => Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude))
      .slice(0, MAX_PLACES);
  } catch {
    return [];
  }
};

export const storePlaces = (places) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(places));
  } catch {
    // Private browsing can block storage; places then last until the page closes.
  }
};
