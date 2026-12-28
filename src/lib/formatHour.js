// The hour on the clock in that place, such as "7 AM". timezone is in seconds.
export const formatHour = (time, timezone) =>
  new Date((time + timezone) * 1000).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric' });
