import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import AskWizard from './components/AskWizard';
import Cloud from './components/Cloud';
import Craters from './components/Craters';
import DemoPanel from './components/DemoPanel';
import Face from './components/Face';
import HourSlider from './components/HourSlider';
import SavedPlaces from './components/SavedPlaces';
import ShareMenu from './components/ShareMenu';
import SunRays from './components/SunRays';
import Stone from './components/Stone';
import UnitToggle from './components/UnitToggle';
import WeatherForm from './components/WeatherForm';
import WeatherScene from './components/WeatherScene';
import useSavedPlaces from './hooks/useSavedPlaces';
import useWeather from './hooks/useWeather';
import { getMood } from './lib/face';
import { formatHour } from './lib/formatHour';
import { loadLastPlace } from './lib/lastPlace';
import { getMoodColors } from './lib/mood';
import { isSamePlace, MAX_PLACES, placeKey, placeTitle } from './lib/savedPlaces';
import { loadUnit, saveUnit, toDegrees } from './lib/units';

// Development only: open /?demo to try every weather state.
const IS_DEMO = import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo');

function App() {
  const { weather, error, lookups, getWeather } = useWeather();
  const [lastPlace] = useState(loadLastPlace);
  const { places, readings, savePlaces } = useSavedPlaces();
  // The place the form starts from. Picking a saved place starts it over.
  const [form, setForm] = useState({ version: 0, place: lastPlace, isAdding: false });
  // The hour being previewed, tied to one lookup so a new one starts at "now".
  const [preview, setPreview] = useState({ lookup: 0, hour: 0 });

  const [unit, setUnit] = useState(loadUnit);

  const [demo, setDemo] = useState(null);
  const orbRef = useRef(null);
  const [isStartled, setIsStartled] = useState(false);
  // What the Wizard is doing, also tied to one lookup.
  const [wizard, setWizard] = useState({ lookup: 0, status: null });

  const handleStrike = useCallback(() => {
    setIsStartled(true);
    orbRef.current?.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(-5%) scale(0.97, 1.04)', offset: 0.25 },
        { transform: 'translateY(0) scale(1.03, 0.97)', offset: 0.6 },
        { transform: 'none' },
      ],
      { duration: 600, easing: 'ease-out' }
    );
  }, []);

  useEffect(() => {
    if (!isStartled) return undefined;
    const timer = setTimeout(() => setIsStartled(false), 1100);
    return () => clearTimeout(timer);
  }, [isStartled]);

  useEffect(() => {
    if (wizard.status !== 'talking') return undefined;
    const timer = setTimeout(() => setWizard({ lookup: 0, status: null }), 3200);
    return () => clearTimeout(timer);
  }, [wizard]);

  useEffect(() => {
    if (lastPlace) getWeather(lastPlace);
  }, [lastPlace, getWeather]);

  const selectSaved = ({ latitude, longitude, name, label }) => {
    const place = { latitude, longitude, name, label };
    setForm(({ version }) => ({ version: version + 1, place, isAdding: false }));
    getWeather(place);
  };

  // The plus empties the search box; the next place found is saved.
  const startAdding = () => setForm(({ version }) => ({ version: version + 1, place: null, isAdding: true }));
  const lookUp = async (place) => {
    const found = await getWeather(place);
    if (!found || !form.isAdding) return;
    setForm((current) => ({ ...current, isAdding: false }));
    if (places.length < MAX_PLACES && !places.some((saved) => isSamePlace(saved, found))) savePlaces([...places, found]);
  };

  const changeUnit = (next) => {
    setUnit(next);
    saveUnit(next);
  };

  const isPreviewing = preview.lookup === lookups;
  const hour = isPreviewing ? preview.hour : 0;
  const reading = weather && { ...weather.readings[hour], ...demo };
  // Until the first lookup the page rests at night, under a crescent moon.
  const time = reading && !reading.isNight ? 'day' : 'night';

  const { condition, temp, isNight } = reading ?? {};
  const colors = useMemo(
    () => getMoodColors(condition && { condition, temp, isNight }),
    [condition, temp, isNight]
  );
  const [glowA, glowB, glowC] = colors.glow;

  const current = weather && { ...weather.place, name: weather.name };
  const savedCurrent = current && places.find((place) => isSamePlace(place, current));
  // The big orb has the newest reading for its own place.
  const placeReadings = current
    ? { ...readings, [placeKey(current)]: { ...weather.readings[0], ...demo } }
    : readings;

  const wizardStatus = wizard.lookup === lookups ? wizard.status : null;
  const mood = (isStartled && 'startled') || wizardStatus || getMood(reading);

  return (
    <main
      className={weather && isPreviewing ? 'container is-previewing' : 'container'}
      data-time={time}
      data-condition={reading?.condition}
    >
      <WeatherScene condition={reading?.condition} isNight={time === 'night'} orbRef={orbRef} onStrike={handleStrike} />
      <div className='controls'>
        <h1><span>Weather</span> <span>Wizard</span></h1>
        {!weather && <p className='intro'>See the weather anywhere, right now.</p>}
        <div className='card finder'>
          <SavedPlaces
            places={places}
            readings={placeReadings}
            current={current}
            unit={unit}
            onSelect={selectSaved}
            onChange={savePlaces}
            onAdd={startAdding}
          />
          <WeatherForm key={form.version} getWeather={lookUp} initialPlace={form.place} isAdding={form.isAdding} />
          <div aria-live='polite'>
            {error && <p className='request-error'>{error}</p>}
          </div>
        </div>
        {weather && <AskWizard key={lookups} place={weather.place} name={weather.name} unit={unit} onStatus={(status) => setWizard({ lookup: lookups, status })} />}
      </div>
      <div className='stage'>
        <div className='orb' ref={orbRef} data-mood={mood}>
          <div
            className={weather ? 'glow' : 'glow is-resting'}
            style={{ '--glow-a': glowA, '--glow-b': glowB, '--glow-c': glowC, '--turn': `${lookups}turn` }}
            aria-hidden='true'
          >
            <div className='aura' />
          </div>
          <SunRays />
          <Cloud className='cloud cloud-back' />
          <div className={weather ? 'disc' : 'disc is-crescent'} aria-hidden='true'>
            <Stone colors={colors} lookups={lookups} isPreviewing={isPreviewing} />
            <div className='disc-shade' />
            <Craters />
            <div className='flash' />
          </div>
          <div className={weather ? 'setting' : 'setting is-empty'} aria-hidden='true' />
          <Cloud className='cloud cloud-left' />
          <Cloud className='cloud cloud-right' />
          <Face mood={mood} isResting={!weather} />
          <div className='reading' aria-live='polite'>
            {reading && (
              <section className='results-container'>
                <h2>{savedCurrent ? placeTitle(savedCurrent) : weather.name || 'Weather Information'}</h2>
                <p className='temperature'>
                  {toDegrees(reading.temp, unit)}<span>°{unit}</span>
                </p>
                <p className='conditions'>{reading.description}</p>
                <p className='feels-like'>Feels like {toDegrees(reading.feelsLike, unit)}°</p>
              </section>
            )}
          </div>
        </div>
        {weather && (
          <section className='card forecast' aria-labelledby='forecast-title'>
            <h2 id='forecast-title'>
              Next 12 hours{hour > 0 && <span> · {formatHour(reading.time, weather.timezone)}</span>}
            </h2>
            <UnitToggle unit={unit} onChange={changeUnit} />
            <HourSlider
              readings={weather.readings}
              timezone={weather.timezone}
              selected={hour}
              unit={unit}
              onSelect={(next) => setPreview({ lookup: lookups, hour: next })}
            />
            <ShareMenu
              key={lookups}
              name={weather.name || 'My spot'}
              reading={reading}
              timezone={weather.timezone}
              unit={unit}
              isNow={hour === 0}
            />
          </section>
        )}
      </div>
      <footer className='credits'>
        Weather by <a href='https://open-meteo.com/'>Open-Meteo</a>. Places from{' '}
        <a href='https://www.geonames.org/'>GeoNames</a> and{' '}
        © <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap contributors</a>.
      </footer>
      {IS_DEMO && <DemoPanel demo={demo} onChange={setDemo} />}
    </main>
  );
}

export default App;
