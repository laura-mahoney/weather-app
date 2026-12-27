import { UNITS } from '../lib/units';

const UnitToggle = ({ unit, onChange }) => (
  <fieldset className="units">
    <legend>Temperature unit</legend>
    {Object.entries(UNITS).map(([value, name]) => (
      <label key={value}>
        <input type="radio" name="unit" aria-label={name} checked={unit === value} onChange={() => onChange(value)} />
        <span>°{value}</span>
      </label>
    ))}
  </fieldset>
);

export default UnitToggle;
