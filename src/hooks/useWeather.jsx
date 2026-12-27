import { useCallback, useRef, useState } from 'react';
import { api } from '../lib/api';
import { saveLastPlace } from '../lib/lastPlace';

const useWeather = () => {
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [lookups, setLookups] = useState(0);
  const latestRequest = useRef(0);

  // place is { latitude, longitude, name?, label? }
  const getWeather = useCallback(async (place) => {
    const request = ++latestRequest.current;
    try {
      const data = await api('weather', {
        params: { lat: place.latitude, lon: place.longitude },
      });
      if (request !== latestRequest.current) return;
      setWeather({ ...data, place, name: place.name || data.name });
      setLookups((count) => count + 1);
      setError(null);
      saveLastPlace(place);
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err.message);
      setWeather(null);
    }
  }, []);

  return { weather, error, lookups, getWeather };
};

export default useWeather;
