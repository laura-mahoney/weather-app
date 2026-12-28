import { toDegrees } from './units';

const formatHour = ({ time }, timezone) =>
  new Date((time + timezone) * 1000).toLocaleString('en-US', { timeZone: 'UTC', weekday: 'long', hour: 'numeric' });

// The message that goes with a shared picture, or on its own by text or email.
export const getShareText = ({ name, reading, timezone, unit, isNow, line }) => {
  const when = isNow ? 'right now' : `on ${formatHour(reading, timezone).replace(' at ', ', ')}`;
  const weather = `${toDegrees(reading.temp, unit)}°${unit}, ${reading.description}, feels like ${toDegrees(reading.feelsLike, unit)}°`;
  const text = `${name} ${when}: ${weather}.\n\nThe Weather Wizard says: “${line}”`;
  // A link is only useful once the site is online.
  return window.location.protocol === 'https:' ? `${text}\n\n${window.location.origin}` : text;
};
