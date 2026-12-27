const RAYS = 16;

// Sits behind the disc, which spans 100 of the 124 units.
const SunRays = () => (
  <svg className="rays" viewBox="-62 -62 124 124" aria-hidden="true">
    <defs>
      {/* Across each ray, so it looks round */}
      <linearGradient id="ray-round" gradientUnits="userSpaceOnUse" x1="-1.4" x2="1.4" y1="0" y2="0">
        <stop className="ray-lit" offset="0" />
        <stop className="ray-mid" offset="0.45" />
        <stop className="ray-dark" offset="1" />
      </linearGradient>
    </defs>
    <g>
      {Array.from({ length: RAYS }, (_, index) => (
        <line
          key={index}
          y1="-53.5"
          y2={index % 2 ? '-55.5' : '-59.5'}
          transform={`rotate(${(360 / RAYS) * index})`}
        />
      ))}
    </g>
  </svg>
);

export default SunRays;
