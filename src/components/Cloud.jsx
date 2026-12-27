import { useId } from 'react';
import { CLOUD_OUTLINE, CLOUD_PUFFS } from '../lib/shapes';

// Each puff is lit from the upper left, and the base falls into shade.
const Cloud = ({ className }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 200 116" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-outline`}>
          <path d={CLOUD_OUTLINE} />
        </clipPath>
        <radialGradient id={`${id}-puff`} cx="0.36" cy="0.26" r="0.78">
          <stop className="cloud-lit" offset="0" />
          <stop className="cloud-mid" offset="0.5" />
          <stop className="cloud-edge" offset="1" />
        </radialGradient>
        <linearGradient id={`${id}-base`} x2="0" y2="1">
          <stop className="cloud-dark" offset="0.45" stopOpacity="0" />
          <stop className="cloud-dark" offset="1" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-outline)`}>
        <path className="cloud-body" d={CLOUD_OUTLINE} />
        {CLOUD_PUFFS.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill={`url(#${id}-puff)`} />
        ))}
        <path d={CLOUD_OUTLINE} fill={`url(#${id}-base)`} />
      </g>
    </svg>
  );
};

export default Cloud;
