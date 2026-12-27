import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

const LOCATION_ERRORS = {
  1: 'Location is blocked for this site. Allow it in your browser, or search for a place.',
  2: "Your device couldn't find its location. Search for a place instead.",
  3: 'Finding your location took too long. Search for a place instead.',
};

const getPosition = () =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 300_000 });
  });

const WeatherForm = ({ getWeather, initialPlace }) => {
  const [mode, setMode] = useState(initialPlace && !initialPlace.label ? 'coordinates' : 'place');
  const [query, setQuery] = useState(initialPlace?.label ?? '');
  const [matches, setMatches] = useState([]);
  const [selected, setSelected] = useState(initialPlace?.label ? initialPlace : null);
  const [searching, setSearching] = useState(null); // 'place' or 'location'
  const [latitude, setLatitude] = useState(String(initialPlace?.latitude ?? ''));
  const [longitude, setLongitude] = useState(String(initialPlace?.longitude ?? ''));
  const [errors, setErrors] = useState({});
  const latestSearch = useRef(0);

  // Picking a saved place replaces this form: drop any search still in flight.
  useEffect(() => () => {
    latestSearch.current += 1;
  }, []);

  // Also makes any search still in flight ignore its answer.
  const resetSearch = () => {
    latestSearch.current += 1;
    setSearching(null);
    setMatches([]);
    setSelected(null);
    setErrors({});
  };

  const handleQueryChange = (e) => {
    resetSearch();
    setQuery(e.target.value);
  };

  const selectPlace = (place) => {
    setMatches([]);
    setSelected(place);
    setLatitude(String(place.latitude));
    setLongitude(String(place.longitude));
    getWeather(place);
  };

  const submitPlace = async () => {
    resetSearch();
    if (!query.trim()) {
      setErrors({ place: 'Enter a city or ZIP code' });
      return;
    }
    const search = latestSearch.current;
    setSearching('place');
    try {
      const places = await api('places', { params: { q: query } });
      if (search !== latestSearch.current) return;
      if (places.length === 0) {
        setErrors({ place: 'No place found. Check the spelling, or add a state or country.' });
      } else if (places.length === 1) {
        selectPlace(places[0]);
      } else {
        setMatches(places);
      }
    } catch (err) {
      if (search !== latestSearch.current) return;
      setErrors({ place: err.message });
    }
    setSearching(null);
  };

  const locateMe = async () => {
    resetSearch();
    if (!navigator.geolocation) {
      setErrors({ place: LOCATION_ERRORS[2] });
      return;
    }
    const search = latestSearch.current;
    setSearching('location');
    try {
      const { coords } = await getPosition();
      // Two decimals is about a kilometer: enough for weather, and more private.
      const latitude = Number(coords.latitude.toFixed(2));
      const longitude = Number(coords.longitude.toFixed(2));
      const place = await api('places/name', { params: { lat: latitude, lon: longitude } });
      if (search !== latestSearch.current) return;
      setQuery(place?.label ?? '');
      selectPlace(place ?? { name: 'Your location', label: 'Your location', latitude, longitude });
    } catch (err) {
      if (search !== latestSearch.current) return;
      setErrors({ place: LOCATION_ERRORS[err.code] ?? err.message });
    }
    setSearching(null);
  };

  const validateCoordinates = () => {
    const newErrors = {};
    if (!latitude.trim() || isNaN(latitude) || latitude < -90 || latitude > 90) {
      newErrors.latitude = 'Latitude must be a number between -90 and 90';
    }
    if (!longitude.trim() || isNaN(longitude) || longitude < -180 || longitude > 180) {
      newErrors.longitude = 'Longitude must be a number between -180 and 180';
    }
    return newErrors;
  };

  const submitCoordinates = () => {
    const validationErrors = validateCoordinates();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      setSelected(null);
      getWeather({ latitude: Number(latitude), longitude: Number(longitude) });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'place') submitPlace();
    else submitCoordinates();
  };

  const switchMode = () => {
    latestSearch.current += 1;
    setSearching(null);
    setMatches([]);
    setErrors({});
    setMode(mode === 'place' ? 'coordinates' : 'place');
  };

  const renderField = (id, label, placeholder, value, onChange, className = 'field') => (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(errors[id])}
        aria-describedby={errors[id] ? `${id}-error` : undefined}
      />
      {errors[id] && (
        <p className="field-error" id={`${id}-error`}>{errors[id]}</p>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="fields">
        {mode === 'place' ? (
          renderField('place', 'City or ZIP code', 'Berkeley, CA', query, handleQueryChange, 'field place-field')
        ) : (
          <>
            {renderField('latitude', 'Latitude', '37.87', latitude, (e) => setLatitude(e.target.value))}
            {renderField('longitude', 'Longitude', '-122.27', longitude, (e) => setLongitude(e.target.value))}
          </>
        )}
      </div>

      {mode === 'place' && (
        <div aria-live="polite">
          {matches.length > 0 && (
            <>
              <p className="matches-label">Which one?</p>
              <ul className="matches">
                {matches.map((place) => (
                  <li key={place.label}>
                    <button type="button" onClick={() => selectPlace(place)}>
                      {place.label}
                      <span className="match-coordinates">
                        {place.latitude.toFixed(2)}, {place.longitude.toFixed(2)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {selected && (
            <p className="resolved">
              <strong>{selected.label}</strong>
              <span>Latitude {selected.latitude}, longitude {selected.longitude}</span>
            </p>
          )}
        </div>
      )}

      <div className="form-links">
        <button type="button" onClick={switchMode}>
          {mode === 'place' ? 'Use coordinates instead' : 'Search by place instead'}
        </button>
        {mode === 'place' && (
          <button type="button" onClick={locateMe}>
            {searching === 'location' ? 'Finding you…' : 'Use my location'}
          </button>
        )}
      </div>
      <button className="submit" type="submit">
        {searching === 'place' ? 'Finding place…' : 'Get weather'}
      </button>
    </form>
  );
};

export default WeatherForm;
