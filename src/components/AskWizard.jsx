import { useState } from 'react';
import { api } from '../lib/api';
import { getForecast } from '../lib/forecast';

// Stand-ins for a place with no name, which don't read well after "in".
const UNNAMED = ['This spot', 'Your location'];

const AskWizard = ({ place, name, unit, onStatus }) => {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (asking) return;
    setReply(null);
    setError(null);
    if (!question.trim()) {
      setError('Tell the Wizard your plans first');
      return;
    }
    setAsking(true);
    onStatus('thinking');
    try {
      const { timezone, readings } = await getForecast(place.latitude, place.longitude);
      setReply(
        await api('wizard', {
          body: {
            question,
            unit,
            place: place.label || name,
            timezone,
            // Numbers only, in the order server/api.js reads them.
            readings: readings.map((r) => [r.time, r.temp, r.feelsLike, r.code, r.wind, r.rainChance]),
          },
        })
      );
      onStatus('talking');
    } catch (err) {
      setError(err.message);
      onStatus(null);
    }
    setAsking(false);
  };

  return (
    <form className="card ask" onSubmit={handleSubmit} noValidate>
      <label htmlFor="question">
        Ask the Wizard for advice about your plans
        {!UNNAMED.includes(name) && (
          <>
            {' in '}
            <span className="ask-place">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.5 15 12 22 12 22s7.5-7 7.5-12.5A7.5 7.5 0 0 0 12 2Zm0 10.3a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6Z" />
              </svg>
              {name}
            </span>
          </>
        )}
      </label>
      <div className="ask-row">
        <input
          id="question"
          type="text"
          maxLength={300}
          autoComplete="off"
          placeholder="Do I need a jacket?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'question-error' : undefined}
        />
        <button type="submit">{asking ? 'Asking…' : 'Ask'}</button>
      </div>
      <div aria-live="polite">
        {error && <p className="field-error" id="question-error">{error}</p>}
        {asking && <p className="ask-status">The Wizard is reading the sky…</p>}
        {reply && (
          <div className="answer">
            {reply.isSample && <p className="answer-sample">Sample answer: the Wizard isn&apos;t connected yet</p>}
            <p>{reply.answer}</p>
          </div>
        )}
      </div>
    </form>
  );
};

export default AskWizard;
