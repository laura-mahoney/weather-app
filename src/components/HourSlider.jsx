const formatHour = (time, timezone) =>
  new Date((time + timezone) * 1000).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric' });

const HourSlider = ({ readings, timezone, selected, onSelect }) => {
  const labels = readings.map(({ time }, index) => (index === 0 ? 'Now' : formatHour(time, timezone)));
  const { temp, description } = readings[selected];

  return (
    <div className="hours" style={{ '--count': readings.length, '--selected': selected }}>
      <input
        type="range"
        min="0"
        max={readings.length - 1}
        step="1"
        value={selected}
        onChange={(e) => onSelect(Number(e.target.value))}
        aria-label="Preview the next 12 hours"
        aria-valuetext={`${labels[selected]}, ${Math.round(temp)} degrees, ${description}`}
      />
      <div className="hours-track" aria-hidden="true">
        <span className="hours-thumb" />
      </div>
      <ol className="hours-list" aria-hidden="true">
        {readings.map((reading, index) => (
          <li key={reading.time} className={index === selected ? 'is-selected' : undefined}>
            <span>{labels[index]}</span>
            <strong>{Math.round(reading.temp)}°</strong>
            <span>{reading.rainChance === null ? '' : `${reading.rainChance}% ${reading.condition === 'snow' ? 'snow' : 'rain'}`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default HourSlider;
