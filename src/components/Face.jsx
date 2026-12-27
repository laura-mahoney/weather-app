import { useEffect, useRef } from 'react';
import { FACES } from '../lib/face';
import { FACE_SHAPES } from '../lib/shapes';

const Eye = ({ x, eyes }) => (
  <g transform={`translate(${x} -5)`}>
    <g className="eye-look">
      <g className="eye-open">
        <ellipse rx="6" ry="7.5" />
        <circle className="eye-shine" cx="2" cy="-3" r="2.2" />
      </g>
    </g>
    <path className="eye-line" d={eyes === 'arched' ? FACE_SHAPES.archedEye : FACE_SHAPES.closedEye} />
    <path className="brow" d={FACE_SHAPES.brow} />
  </g>
);

const Face = ({ mood, isResting }) => {
  const ref = useRef(null);
  const { eyes, mouth } = FACES[mood];
  const isOpen = mouth === 'open';
  // Keep the last line while the mouth is open, so it closes back smoothly.
  const line = isOpen ? FACES.happy.mouth : mouth;

  // The eyes follow the pointer.
  useEffect(() => {
    const look = ({ clientX, clientY }) => {
      const face = ref.current;
      const box = face.getBoundingClientRect();
      const dx = clientX - (box.left + box.width / 2);
      const dy = clientY - (box.top + box.height / 2);
      // Full reach once the pointer is 250px away.
      const reach = Math.max(250, Math.hypot(dx, dy));
      face.style.setProperty('--look-x', (dx / reach).toFixed(2));
      face.style.setProperty('--look-y', (dy / reach).toFixed(2));
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, []);

  return (
    <svg
      ref={ref}
      className={isResting ? 'face is-resting' : 'face'}
      data-mood={mood}
      data-eyes={eyes}
      data-mouth={isOpen ? 'open' : 'line'}
      viewBox="-50 -27 100 54"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="blush-warm">
          <stop offset="0.4" stopColor="#ff5f87" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff5f87" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="blush-cold">
          <stop offset="0.4" stopColor="#3f86ff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#3f86ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shades-shine" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0d20" />
          <stop offset="1" stopColor="#4a3f8c" />
        </linearGradient>
      </defs>
      <ellipse className="cheek" cx="-32" cy="7" rx="9" ry="6" />
      <ellipse className="cheek" cx="32" cy="7" rx="9" ry="6" />
      <Eye x={-20} eyes={eyes} />
      <Eye x={20} eyes={eyes} />
      <g transform="translate(0 7)">
        <path className="mouth-line" d={line} />
        <g className="mouth-open">
          <path d={FACE_SHAPES.openMouth} />
          <path className="tongue" d={FACE_SHAPES.tongue} />
        </g>
      </g>
      <g className="shades">
        <path d={FACE_SHAPES.shades} fill="url(#shades-shine)" />
        <path className="glint" d={FACE_SHAPES.glint} />
      </g>
      <path className="sweat" d={FACE_SHAPES.sweat} />
      <g className="zzz">
        <path d={FACE_SHAPES.snooze} />
        <path d={FACE_SHAPES.snooze} />
        <path d={FACE_SHAPES.snooze} />
      </g>
    </svg>
  );
};

export default Face;
