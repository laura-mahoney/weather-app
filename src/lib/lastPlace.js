// Remembers the last lookup in this browser only.
const KEY = 'weather-wizard:last-place';

export const loadLastPlace = () => {
  try {
    const place = JSON.parse(localStorage.getItem(KEY));
    return Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude) ? place : null;
  } catch {
    return null;
  }
};

export const saveLastPlace = (place) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // Private browsing can block storage; the app works without it.
  }
};
