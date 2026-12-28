import { useEffect, useRef, useState } from 'react';
import { getMood } from '../lib/face';
import { drawShareCard, readPalette } from '../lib/shareCard';
import { getShareText } from '../lib/shareText';
import { WIZARD_LINES } from '../lib/wizardLines';

const TYPE = 'image/png';

const toBlob = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), TYPE);
  });

const canCopy = () => Boolean(navigator.clipboard?.write && window.ClipboardItem);

const getFileName = (name) => {
  const slug = name.normalize('NFD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/\s+/g, '-');
  return ['weather-wizard', slug].filter(Boolean).join('-') + '.png';
};

// Opens the device's own share menu. Returns false if it has none.
const shareNatively = async ({ canvas, name, text }) => {
  if (!navigator.share) return false;
  try {
    const files = [new File([await toBlob(canvas)], getFileName(name), { type: TYPE })];
    await navigator.share(navigator.canShare?.({ files }) ? { files, text } : { text });
    return true;
  } catch (error) {
    // Closing the share menu also lands here.
    return error.name === 'AbortError';
  }
};

const ShareMenu = ({ name, reading, timezone, unit, isNow }) => {
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  // What the page showed when the button was pressed.
  const [shared, setShared] = useState(null);
  const [status, setStatus] = useState('');
  const isOpen = Boolean(shared);

  useEffect(() => {
    if (!isOpen) return undefined;
    rootRef.current.querySelector('.share-menu a').focus();
    const closeOutside = ({ target }) => !rootRef.current.contains(target) && setShared(null);
    const closeOnEscape = ({ key }) => {
      if (key !== 'Escape') return;
      setShared(null);
      buttonRef.current.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const open = async () => {
    setStatus('');
    if (isOpen) return setShared(null);
    const lines = WIZARD_LINES[getMood(reading)];
    const line = lines[Math.floor(Math.random() * lines.length)];
    const canvas = document.createElement('canvas');
    const palette = readPalette(rootRef.current.closest('.container'));
    drawShareCard(canvas, { name, reading, timezone, unit, palette }, line);
    const next = { canvas, name, text: getShareText({ name, reading, timezone, unit, isNow, line }) };
    if (!(await shareNatively(next))) setShared(next);
  };

  const finish = (message = '') => {
    setStatus(message);
    setShared(null);
    buttonRef.current.focus();
  };

  const copy = async () => {
    try {
      // Safari needs the promise itself, not the finished picture.
      await navigator.clipboard.write([new ClipboardItem({ [TYPE]: toBlob(shared.canvas) })]);
      finish('Picture copied. Paste it into a message.');
    } catch {
      finish("Copying didn't work. Save the picture instead.");
    }
  };

  const save = async () => {
    try {
      const url = URL.createObjectURL(await toBlob(shared.canvas));
      const link = document.createElement('a');
      link.href = url;
      link.download = getFileName(shared.name);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      finish();
    } catch {
      finish("The picture couldn't be saved. Try again.");
    }
  };

  const text = encodeURIComponent(shared?.text ?? '');
  const subject = encodeURIComponent(`The weather in ${shared?.name}`);

  return (
    <div className="share" ref={rootRef}>
      <button ref={buttonRef} type="button" className="share-open" aria-expanded={isOpen} onClick={open}>
        Share this weather
      </button>
      {shared && (
        <ul className="share-menu" aria-label="Share by">
          <li><a href={`sms:?&body=${text}`} onClick={() => finish()}>Text message</a></li>
          <li><a href={`mailto:?subject=${subject}&body=${text}`} onClick={() => finish()}>Email</a></li>
          <li>
            <a href={`https://wa.me/?text=${text}`} target="_blank" rel="noreferrer" onClick={() => finish()}>
              WhatsApp
            </a>
          </li>
          {canCopy() && <li><button type="button" onClick={copy}>Copy picture</button></li>}
          <li><button type="button" onClick={save}>Save picture</button></li>
        </ul>
      )}
      <p className="share-status" aria-live="polite">{status}</p>
    </div>
  );
};

export default ShareMenu;
