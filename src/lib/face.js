// Mouth lines share one shape, so browsers can morph between them.
const MOUTHS = {
  small: 'M-4 1Q-2 3.5 0 3.5Q2 3.5 4 1',
  smile: 'M-7 0Q-4 5.5 0 5.5Q4 5.5 7 0',
  grin: 'M-10 -1Q-5.5 7.5 0 7.5Q5.5 7.5 10 -1',
  flat: 'M-6 2.5Q-3 2.5 0 2.5Q3 2.5 6 2.5',
  frown: 'M-6 5Q-3 0.5 0 0.5Q3 0.5 6 5',
  wavy: 'M-9 2.5Q-4.5 -4 0 2.5Q4.5 9 9 2.5',
  hmm: 'M-1 3Q1.5 2 4 1.5Q6.5 1 9 -0.5',
};

// eyes: open, wide, closed (asleep) or arched (smiling). mouth: a line above, or "open".
export const FACES = {
  asleep: { eyes: 'closed', mouth: MOUTHS.small },
  happy: { eyes: 'open', mouth: MOUTHS.smile },
  calm: { eyes: 'open', mouth: MOUTHS.small },
  squint: { eyes: 'arched', mouth: MOUTHS.grin },
  shades: { eyes: 'open', mouth: MOUTHS.grin },
  hot: { eyes: 'closed', mouth: 'open' },
  curious: { eyes: 'open', mouth: MOUTHS.small },
  grumpy: { eyes: 'open', mouth: MOUTHS.frown },
  nervous: { eyes: 'open', mouth: MOUTHS.wavy },
  playful: { eyes: 'arched', mouth: 'open' },
  shiver: { eyes: 'closed', mouth: MOUTHS.wavy },
  startled: { eyes: 'wide', mouth: 'open' },
  thinking: { eyes: 'open', mouth: MOUTHS.hmm },
  talking: { eyes: 'open', mouth: 'open' },
};

const FREEZING = 32;
const SUNGLASSES = 80;
const TOO_HOT = 95;

export const getMood = (reading) => {
  if (!reading) return 'asleep';
  const { condition, isNight, temp } = reading;
  if (condition.startsWith('thunder')) return 'nervous';
  if (temp <= FREEZING) return 'shiver';
  if (temp >= TOO_HOT) return 'hot';
  if (condition === 'rain') return 'grumpy';
  if (condition === 'drizzle') return 'curious';
  if (condition === 'snow') return 'playful';
  if (isNight) return 'asleep';
  if (condition === 'clear') return temp >= SUNGLASSES ? 'shades' : 'squint';
  return condition === 'cloudy' ? 'calm' : 'happy';
};
