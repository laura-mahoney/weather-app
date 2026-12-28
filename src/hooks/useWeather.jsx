import { useCallback, useRef, useState } from 'react';
import { api } from '../lib/api';
import { saveLastPlace } from '../lib/lastPlace';

const useWeather = () => {
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [lookups, setLookups] = useState(0);
  const latestRequest = useRef(0);

  // place is { latitude, longitude, name?, label? }. Returns it with its name,
  // or null if the weather did not arrive.
  const getWeather = useCallback(async (place) => {
    const request = ++latestRequest.current;
    try {
      const params = { lat: place.latitude, lon: place.longitude };
      const [data, spot] = await Promise.all([
        api('weather', { params }),
        // Typed coordinates have no name yet. The weather can do without one.
        place.name ? place : api('places/name', { params }).catch(() => null),
      ]);
      if (request !== latestRequest.current) return null;
      const name = spot?.name ?? 'This spot';
      setWeather({ ...data, place, name });
      setLookups((count) => count + 1);
      setError(null);
      saveLastPlace(place);
      return { ...place, name };
    } catch (err) {
      if (request !== latestRequest.current) return null;
      setError(err.message);
      setWeather(null);
      return null;
    }
  }, []);

  return { weather, error, lookups, getWeather };
};

export default useWeather;
