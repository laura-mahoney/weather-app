// Mood ring: temperature in °F to a color wheel hue, blended between stops.
const MOODS = [
  [10, 270], // violet
  [32, 215], // blue
  [50, 178], // teal
  [65, 135], // green
  [80, 45], // amber
  [98, 0], // red
];

export const RESTING_HUE = 280; // bright purple

export const getMoodHue = (temp) => {
  const next = MOODS.findIndex(([stop]) => temp <= stop);
  if (next === 0) return MOODS[0][1];
  if (next === -1) return MOODS[MOODS.length - 1][1];
  const [lowTemp, lowHue] = MOODS[next - 1];
  const [highTemp, highHue] = MOODS[next];
  return lowHue + ((temp - lowTemp) / (highTemp - lowTemp)) * (highHue - lowHue);
};
