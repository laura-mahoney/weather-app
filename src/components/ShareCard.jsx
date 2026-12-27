import { useEffect, useRef, useState } from 'react';
import { getMood } from '../lib/face';
import { drawShareCard, FORMATS, readPalette } from '../lib/shareCard';
import { toDegrees } from '../lib/units';
import { WIZARD_LINES } from '../lib/wizardLines';

const TYPE = 'image/png';

const toBlob = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), TYPE);
  });

const canShareFiles = () =>
  Boolean(navigator.canShare?.({ files: [new File([''], 'card.png', { type: TYPE })] }));
const canCopy = () => Boolean(navigator.clipboard?.write && window.ClipboardItem);

const getFileName = (name) => {
  const slug = name.normalize('NFD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/\s+/g, '-');
  return ['weather-wizard', slug].filter(Boolean).join('-') + '.png';
};

const ShareDialog = ({ card, onClose }) => {
  const lines = WIZARD_LINES[getMood(card.reading)];
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const [format, setFormat] = useState('story');
  const [line, setLine] = useState(lines[0]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);

  useEffect(() => {
    drawShareCard(canvasRef.current, card, format, line);
  }, [card, format, line]);

  const share = async () => {
    setStatus('');
    try {
      const blob = await toBlob(canvasRef.current);
      await navigator.share({ files: [new File([blob], getFileName(card.name), { type: TYPE })] });
    } catch (error) {
      // Closing the share sheet also lands here.
      if (error.name !== 'AbortError') setStatus("Sharing didn't work. Save the image instead.");
    }
  };

  const save = async () => {
    setStatus('');
    try {
      const url = URL.createObjectURL(await toBlob(canvasRef.current));
      const link = document.createElement('a');
      link.href = url;
      link.download = getFileName(card.name);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setStatus("The image couldn't be saved. Try again.");
    }
  };

  const copy = async () => {
    setStatus('');
    try {
      // Safari needs the promise itself, not the finished picture.
      await navigator.clipboard.write([new ClipboardItem({ [TYPE]: toBlob(canvasRef.current) })]);
      setStatus('Copied. Paste it into a message.');
    } catch {
      setStatus("Copying didn't work. Save the image instead.");
    }
  };

  const hasShare = canShareFiles();

  return (
    <dialog
      ref={dialogRef}
      className="share-dialog"
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <div className="share-body">
        <canvas
          ref={canvasRef}
          className="share-preview"
          role="img"
          aria-label={`Card preview: ${card.name}, ${toDegrees(card.reading.temp, card.unit)} degrees, ${card.reading.description}`}
        />
        <div className="share-options">
          <h2 id="share-title">Share this weather</h2>
          <fieldset>
            <legend>Size</legend>
            <div className="share-formats">
              {Object.entries(FORMATS).map(([name, { label }]) => (
                <label key={name}>
                  <input
                    type="radio"
                    name="share-format"
                    checked={format === name}
                    onChange={() => setFormat(name)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="share-line">
            <label htmlFor="share-line">The Wizard says</label>
            <input
              id="share-line"
              type="text"
              maxLength={80}
              autoComplete="off"
              value={line}
              onChange={(e) => setLine(e.target.value)}
            />
            <button
              type="button"
              className="share-link"
              onClick={() => setLine(lines[(lines.indexOf(line) + 1) % lines.length])}
            >
              Try another line
            </button>
          </div>
          <div className="share-actions">
            {hasShare && <button type="button" className="is-main" onClick={share}>Share</button>}
            <button type="button" className={hasShare ? undefined : 'is-main'} onClick={save}>Save image</button>
            {canCopy() && <button type="button" onClick={copy}>Copy image</button>}
          </div>
          <p className="share-status" aria-live="polite">{status}</p>
          <button type="button" className="share-link" onClick={onClose}>Close</button>
        </div>
      </div>
    </dialog>
  );
};

const ShareCard = ({ name, reading, timezone, unit }) => {
  // What the page showed when the window was opened.
  const [card, setCard] = useState(null);

  const open = (e) =>
    setCard({ name, reading, timezone, unit, palette: readPalette(e.currentTarget.closest('.container')) });

  return (
    <>
      <button type="button" className="share-open" onClick={open}>Share this weather</button>
      {card && <ShareDialog card={card} onClose={() => setCard(null)} />}
    </>
  );
};

export default ShareCard;
