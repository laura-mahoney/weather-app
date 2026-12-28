import { useState } from 'react';
import { isSamePlace, MAX_PLACES, placeKey, placeTitle } from '../lib/savedPlaces';
import { toDegrees } from '../lib/units';
import MiniOrb from './MiniOrb';

const describe = (place, reading, unit) =>
  [placeTitle(place), reading && `${toDegrees(reading.temp, unit)} degrees, ${reading.description}`]
    .filter(Boolean)
    .join(', ');

// current is the place on the big orb, if any.
const SavedPlaces = ({ places, readings, current, unit, onSelect, onChange, onAdd }) => {
  // While editing, the rows shown. Removed places stay listed so they can be undone.
  const [rows, setRows] = useState(null);

  const isSaved = (place) => places.some((saved) => isSamePlace(saved, place));
  const canSave = current && !isSaved(current);
  const isFull = places.length >= MAX_PLACES;

  if (!rows && places.length === 0 && !canSave) return null;

  const rename = (place, nickname) =>
    onChange(places.map((saved) => (isSamePlace(saved, place) ? { ...saved, nickname } : saved)));

  const remove = (place) => {
    setRows(rows.map((row) => (isSamePlace(row, place) ? place : row)));
    onChange(places.filter((saved) => !isSamePlace(saved, place)));
  };

  // Puts the place back where it was.
  const restore = (place) =>
    onChange(
      rows
        .map((row) => places.find((saved) => isSamePlace(saved, row)) ?? (isSamePlace(row, place) ? row : null))
        .filter(Boolean)
    );

  return (
    <section className="places" aria-labelledby="places-title">
      <div className="places-heading">
        <h2 id="places-title">Your places</h2>
        {(rows || places.length > 0) && (
          <button type="button" onClick={() => setRows(rows ? null : places)}>
            {rows ? 'Done' : 'Edit'}
          </button>
        )}
      </div>

      {rows ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRows(null);
          }}
        >
          <ul className="places-edit">
            {rows.map((row) => {
              const saved = places.find((place) => isSamePlace(place, row));
              return (
                <li key={placeKey(row)}>
                  <MiniOrb reading={readings[placeKey(row)]} />
                  {saved ? (
                    <input
                      type="text"
                      aria-label={`Nickname for ${row.name}`}
                      placeholder={row.name}
                      maxLength={24}
                      autoComplete="off"
                      value={saved.nickname ?? row.name}
                      onChange={(e) => rename(saved, e.target.value)}
                    />
                  ) : (
                    <p>{placeTitle(row)} removed</p>
                  )}
                  <button type="button" onClick={() => (saved ? remove(saved) : restore(row))}>
                    {saved ? 'Remove' : 'Undo'}
                    <span className="visually-hidden"> {placeTitle(saved ?? row)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </form>
      ) : (
        <>
          <ul className="places-row">
            {places.map((place) => {
              const reading = readings[placeKey(place)];
              return (
                <li key={placeKey(place)}>
                  <button
                    type="button"
                    aria-label={describe(place, reading, unit)}
                    aria-current={Boolean(current && isSamePlace(place, current))}
                    onClick={() => onSelect(place)}
                  >
                    <MiniOrb reading={reading} />
                    <span className="place-name">{placeTitle(place)}</span>
                    <strong>{reading ? `${toDegrees(reading.temp, unit)}°` : '–'}</strong>
                  </button>
                </li>
              );
            })}
            {!isFull && (
              <li>
                <button
                  type="button"
                  aria-label={canSave ? `Save ${placeTitle(current)}` : 'Add a place'}
                  onClick={() => (canSave ? onChange([...places, current]) : onAdd())}
                >
                  <span className="mini mini-add" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M12 5V19M5 12H19" /></svg>
                  </span>
                  <span className="place-name">{canSave ? placeTitle(current) : 'Add place'}</span>
                  {canSave && <strong>Save</strong>}
                </button>
              </li>
            )}
          </ul>
          {canSave && isFull && (
            <p className="places-full">
              You can save up to {MAX_PLACES} places. Remove one to add {placeTitle(current)}.
            </p>
          )}
        </>
      )}
    </section>
  );
};

export default SavedPlaces;
