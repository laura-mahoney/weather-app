// Readings arrive in °F, and mood colors and faces depend on that. Only what
// people read is converted.
const KEY = 'weather-wizard:unit';
export const UNITS = { F: 'Fahrenheit', C: 'Celsius' };

// Places where people use Fahrenheit. Everywhere else starts in Celsius.
const FAHRENHEIT_REGIONS = ['US', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH', 'LR', 'PR', 'GU', 'VI', 'AS', 'MP'];

export const loadUnit = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved in UNITS) return saved;
  } catch {
    // Private browsing can block storage; the region decides instead.
  }
  const { region = 'US' } = new Intl.Locale(navigator.language || 'en-US');
  return FAHRENHEIT_REGIONS.includes(region) ? 'F' : 'C';
};

export const saveUnit = (unit) => {
  try {
    localStorage.setItem(KEY, unit);
  } catch {
    // The choice then lasts until the page closes.
  }
};

// A whole number of degrees in the chosen unit.
export const toDegrees = (temp, unit) => Math.round(unit === 'C' ? ((temp - 32) * 5) / 9 : temp);
