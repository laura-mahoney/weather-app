import { useState } from 'react';
import { api } from '../lib/api';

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
      setReply(
        await api('wizard', {
          body: {
            question,
            unit,
            place: place.label || name,
            latitude: place.latitude,
            longitude: place.longitude,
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
    <form className="ask" onSubmit={handleSubmit} noValidate>
      <label htmlFor="question">Ask the Wizard about your plans</label>
      <div className="ask-row">
        <input
          id="question"
          type="text"
          maxLength={300}
          autoComplete="off"
          placeholder="Biking to work at 8, home at 6"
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
