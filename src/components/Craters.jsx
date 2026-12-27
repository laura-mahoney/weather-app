import { CRATERS } from '../lib/shapes';

// Dents in the moon: dark where the rim blocks the light, bright where it catches it.
const Craters = () => (
  <svg className="craters" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="crater-floor" x2="1" y2="1">
        <stop offset="0" stopColor="#0f0d20" stopOpacity="0.34" />
        <stop offset="1" stopColor="#0f0d20" stopOpacity="0.07" />
      </linearGradient>
      <linearGradient id="crater-rim" x2="1" y2="1">
        <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.75" />
      </linearGradient>
    </defs>
    {CRATERS.map(([x, y, r]) => (
      <g key={x} transform={`translate(${x * 100} ${y * 100})`}>
        <circle r={r * 100} fill="url(#crater-floor)" />
        <circle r={r * 100} fill="none" stroke="url(#crater-rim)" strokeWidth="0.7" />
      </g>
    ))}
  </svg>
);

export default Craters;
