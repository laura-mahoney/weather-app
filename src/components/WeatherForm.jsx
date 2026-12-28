import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import PlaceSearch from './PlaceSearch';

const LOCATION_ERRORS = {
  1: 'Location is blocked for this site. Allow it in your browser, or search for a place.',
  2: "Your device couldn't find its location. Search for a place instead.",
  3: 'Finding your location took too long. Search for a place instead.',
};

const getPosition = () =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000, maximumAge: 300_000 });
  });

// While adding, the next place found is also saved.
const WeatherForm = ({ getWeather, initialPlace, isAdding }) => {
  const [mode, setMode] = useState(initialPlace && !initialPlace.label ? 'coordinates' : 'place');
  const [query, setQuery] = useState(initialPlace?.label ?? '');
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
    setSelected(null);
    setErrors({});
  };

  const handleQueryChange = (text) => {
    resetSearch();
    setQuery(text);
  };

  const selectPlace = (place) => {
    setErrors({});
    setQuery(place.label ?? '');
    setSelected(place);
    setLatitude(String(place.latitude));
    setLongitude(String(place.longitude));
    getWeather(place);
  };

  const submitPlace = async () => {
    // Nothing was typed since the last pick, so refresh it.
    if (selected && query === selected.label) {
      getWeather(selected);
      return;
    }
    resetSearch();
    if (!query.trim()) {
      setErrors({ place: 'Enter a city or ZIP code' });
      return;
    }
    const search = latestSearch.current;
    setSearching('place');
    try {
      // The best match first; the slower, complete search knows some smaller towns.
      let places = await api('places/suggest', { params: { q: query } });
      if (places.length === 0) places = await api('places', { params: { q: query } });
      if (search !== latestSearch.current) return;
      if (places.length === 0) {
        setErrors({ place: 'No place found. Check the spelling, or add a state or country.' });
      } else {
        selectPlace(places[0]);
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
    setErrors({});
    setMode(mode === 'place' ? 'coordinates' : 'place');
  };

  const renderField = (id, label, placeholder, value, onChange) => (
    <div className="field">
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
      <div className={mode === 'place' ? 'fields' : 'fields has-coordinates'}>
        {mode === 'place' ? (
          <PlaceSearch
            label={isAdding ? 'Add a city or ZIP code' : 'City or ZIP code'}
            query={query}
            error={errors.place}
            shouldFocus={isAdding}
            isDone={Boolean(selected)}
            onType={handleQueryChange}
            onPick={selectPlace}
          />
        ) : (
          <>
            {renderField('latitude', 'Latitude', '37.87', latitude, (e) => setLatitude(e.target.value))}
            {renderField('longitude', 'Longitude', '-122.27', longitude, (e) => setLongitude(e.target.value))}
          </>
        )}
        <button className="submit" type="submit">
          {searching === 'place' ? 'Finding…' : 'Get weather'}
        </button>
      </div>

      {mode === 'place' && (
        <div aria-live="polite">
          {selected && (
            <p className="resolved">
              {selected.label !== query && <strong>{selected.label}</strong>}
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
    </form>
  );
};

export default WeatherForm;
