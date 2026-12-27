import { CLOUD_SHAPES } from '../lib/shapes';

const Cloud = ({ className }) => (
  <svg className={className} viewBox="0 0 200 116" aria-hidden="true">
    <path className="cloud-shade" d={CLOUD_SHAPES.shade} />
    <path className="cloud-top" d={CLOUD_SHAPES.top} />
  </svg>
);

export default Cloud;
