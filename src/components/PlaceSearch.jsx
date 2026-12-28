import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

const FEWEST_LETTERS = 3;
const PAUSE = 180; // milliseconds of quiet before looking

// A search box with matching places dropping down while typing.
const PlaceSearch = ({ label, query, error, shouldFocus, isDone, onType, onPick }) => {
  const [matches, setMatches] = useState(null); // null until an answer arrives
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [room, setRoom] = useState(320);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const latest = useRef(0);

  useEffect(() => {
    if (shouldFocus) inputRef.current.focus();
  }, [shouldFocus]);

  // Leaving the box puts a phone's keyboard away, and coming back selects the
  // old name so typing replaces it.
  useEffect(() => {
    if (isDone) inputRef.current.blur();
  }, [isDone]);

  // Typing again, picking or leaving makes an answer on its way too late.
  const cancel = () => {
    latest.current += 1;
    return latest.current;
  };
  useEffect(() => () => {
    latest.current += 1;
  }, []);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const close = () => {
    cancel();
    setIsOpen(false);
    setActive(-1);
  };

  const handleChange = (e) => {
    const text = e.target.value;
    onType(text);
    setActive(-1);
    const search = cancel();
    if (text.trim().length < FEWEST_LETTERS) {
      setMatches(null);
      setIsOpen(false);
      return;
    }
    setTimeout(async () => {
      if (search !== latest.current) return;
      try {
        const places = await api('places/suggest', { params: { q: text } });
        if (search !== latest.current) return;
        // The page ends at the bottom of the sky, so the list scrolls instead.
        const page = inputRef.current.closest('.container').getBoundingClientRect();
        setRoom(Math.max(150, Math.min(340, page.bottom - inputRef.current.getBoundingClientRect().bottom - 20)));
        setMatches(places);
        setIsOpen(true);
      } catch {
        // The button still searches, and says what went wrong.
      }
    }, PAUSE);
  };

  const pick = (place) => {
    close();
    onPick(place);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      if (isOpen && active >= 0) {
        e.preventDefault();
        pick(matches[active]);
      } else {
        close();
      }
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      close();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches?.length) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive(isOpen ? (Math.max(active, step === 1 ? -1 : 0) + step + matches.length) % matches.length : 0);
      setIsOpen(true);
    }
  };

  const hasList = isOpen && matches?.length > 0;
  return (
    <div className="field place-field">
      <label htmlFor="place">{label}</label>
      <input
        ref={inputRef}
        id="place"
        type="text"
        role="combobox"
        placeholder="Berkeley, CA"
        autoComplete="off"
        autoCorrect="off"
        spellCheck="false"
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={(e) => e.target.select()}
        onBlur={close}
        aria-expanded={hasList}
        aria-controls="place-matches"
        aria-autocomplete="list"
        aria-activedescendant={hasList && active >= 0 ? `place-match-${active}` : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'place-error' : undefined}
      />
      <ul
        ref={listRef}
        className="matches"
        id="place-matches"
        role="listbox"
        aria-label="Matching places"
        hidden={!hasList}
        style={{ maxHeight: room }}
        // Keeps the cursor in the box, so a press does not close the list first.
        onMouseDown={(e) => e.preventDefault()}
      >
        {hasList &&
          matches.map((place, index) => {
            const [name, ...rest] = place.label.split(', ');
            return (
              <li
                key={place.label}
                id={`place-match-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseMove={() => index !== active && setActive(index)}
                onClick={() => pick(place)}
              >
                <strong>{name}</strong> <span>{rest.join(', ')}</span>
              </li>
            );
          })}
      </ul>
      <p className="matches-none" role="status">
        {isOpen && matches?.length === 0 ? 'No matches yet. Keep typing, or check the spelling.' : ''}
      </p>
      {error && <p className="field-error" id="place-error">{error}</p>}
    </div>
  );
};

export default PlaceSearch;
