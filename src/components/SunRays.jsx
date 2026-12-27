const RAYS = 16;

// Sits behind the disc, which spans 100 of the 124 units.
const SunRays = () => (
  <svg className="rays" viewBox="-62 -62 124 124" aria-hidden="true">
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
