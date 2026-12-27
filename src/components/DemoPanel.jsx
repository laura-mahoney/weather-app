const STATES = [
  ['clear', 'Sunny', 'clear sky'],
  ['partly-cloudy', 'Partly cloudy', 'few clouds'],
  ['rain', 'Rain', 'moderate rain'],
  ['thunder', 'Thunder', 'thunderstorm'],
  ['thunder-rain', 'Thunder + rain', 'thunderstorm with rain'],
  ['drizzle', 'Drizzle', 'light drizzle'],
  ['cloudy', 'Cloudy', 'overcast clouds'],
  ['snow', 'Snow', 'light snow'],
];

const TEMPERATURES = [
  ['Freezing', 20],
  ['Mild', 65],
  ['Warm', 84],
  ['Hot', 101],
];

const DemoPanel = ({ demo, onChange }) => {
  const isNight = demo?.isNight ?? false;
  return (
    <aside className="demo" aria-label="Weather preview">
      {STATES.map(([condition, label, description]) => (
        <button
          key={condition}
          type="button"
          aria-pressed={demo?.condition === condition}
          onClick={() => onChange({ ...demo, condition, description, isNight })}
        >
          {label}
        </button>
      ))}
      {TEMPERATURES.map(([label, temp]) => (
        <button
          key={label}
          type="button"
          aria-pressed={demo?.temp === temp}
          onClick={() => onChange({ ...demo, temp, feelsLike: temp })}
        >
          {label} {temp}°
        </button>
      ))}
      <button
        type="button"
        className="demo-time"
        onClick={() => onChange({ condition: 'clear', description: 'clear sky', ...demo, isNight: !isNight })}
      >
        {isNight ? 'Switch to day' : 'Switch to night'}
      </button>
      <button type="button" onClick={() => onChange(null)}>Real weather</button>
    </aside>
  );
};

export default DemoPanel;
