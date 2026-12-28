import { formatHour } from '../lib/formatHour';
import { getMoodColors } from '../lib/mood';
import { toDegrees } from '../lib/units';

// How many hours apart the labels are. The slider stops at every hour.
const LABEL_EVERY = 3;

const HourSlider = ({ readings, timezone, selected, unit, onSelect }) => {
  const labels = readings.map(({ time }, index) => (index === 0 ? 'Now' : formatHour(time, timezone)));
  const { temp, description } = readings[selected];

  return (
    <div className="hours" style={{ '--count': Math.ceil(readings.length / LABEL_EVERY), '--at': selected / (readings.length - 1) }}>
      <input
        type="range"
        min="0"
        max={readings.length - 1}
        step="1"
        value={selected}
        onChange={(e) => onSelect(Number(e.target.value))}
        aria-label="Preview the next 12 hours"
        aria-valuetext={`${labels[selected]}, ${toDegrees(temp, unit)} degrees, ${description}`}
      />
      <div
        className="hours-track"
        style={{ backgroundImage: `linear-gradient(90deg, ${readings.map((reading) => getMoodColors(reading).bar).join(', ')})` }}
        aria-hidden="true"
      >
        <span className="hours-thumb" />
      </div>
      <ol className="hours-list" aria-hidden="true">
        {readings.map((reading, index) => index % LABEL_EVERY === 0 && (
          <li key={reading.time} className={index === selected ? 'is-selected' : undefined}>
            <span>{labels[index]}</span>
            <strong>{toDegrees(reading.temp, unit)}°</strong>
            <span>{reading.rainChance === null ? '' : `${reading.rainChance}% ${reading.condition === 'snow' ? 'snow' : 'rain'}`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default HourSlider;
