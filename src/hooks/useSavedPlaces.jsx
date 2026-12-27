import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { loadPlaces, placeKey, STORAGE_KEY, storePlaces } from '../lib/savedPlaces';

const FRESH_FOR = 10 * 60 * 1000;
const CHECK_EVERY = 60 * 1000;

const useSavedPlaces = () => {
  const [places, setPlaces] = useState(loadPlaces);
  const [readings, setReadings] = useState({}); // current weather by placeKey
  const requestedAt = useRef({});

  const savePlaces = useCallback((next) => {
    setPlaces(next);
    storePlaces(next);
  }, []);

  // Another tab changed the list.
  useEffect(() => {
    const sync = ({ key }) => {
      if (key === STORAGE_KEY) setPlaces(loadPlaces());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  // Keep every place current while the page is being looked at.
  useEffect(() => {
    const refresh = () => {
      if (document.hidden) return;
      places.forEach(async (place) => {
        const key = placeKey(place);
        if (Date.now() - (requestedAt.current[key] ?? 0) < FRESH_FOR) return;
        requestedAt.current[key] = Date.now();
        try {
          const reading = await api('weather/now', { params: { lat: place.latitude, lon: place.longitude } });
          setReadings((all) => ({ ...all, [key]: reading }));
        } catch {
          delete requestedAt.current[key]; // Try again at the next check.
        }
      });
    };
    refresh();
    const timer = setInterval(refresh, CHECK_EVERY);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [places]);

  return { places, readings, savePlaces };
};

export default useSavedPlaces;
