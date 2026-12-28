// Mood ring colors for each kind of weather, by day and by night.
// stone: the swirl, from its cool end to its warm end; the rim leans warm.
// touch: where a finger warms it. glow: the light around it. bar: the slider.
const DAY = {
  clear: {
    stone: ['#fff2a0', '#ffe14f', '#ffca30', '#ffa227', '#ff6a35'],
    touch: ['#ff8420', '#ff4a30'],
    glow: ['#ffe14a', '#ffb51f', '#ff8233'],
    bar: '#ffb01f',
  },
  'partly-cloudy': {
    stone: ['#fff8d6', '#ffe88c', '#ffd154', '#ffb145', '#ff8a55'],
    touch: ['#ff9a3c', '#ff6042'],
    glow: ['#fff0a0', '#ffd04a', '#ffa552'],
    bar: '#ffc13d',
  },
  cloudy: {
    stone: ['#c9d6ea', '#f1efe6', '#fdeebd', '#f8d78c', '#f3b56c'],
    touch: ['#ffc457', '#ff9350'],
    glow: ['#fffbe8', '#ffe9ac', '#ffd48a'],
    bar: '#f3c365',
  },
  drizzle: {
    stone: ['#74aef5', '#a6d0fb', '#dbe9f7', '#fdeec0', '#ffd27c'],
    touch: ['#ffdf8a', '#ffb052'],
    glow: ['#ffffff', '#fff0be', '#bcdcff'],
    bar: '#8cc0f7',
  },
  rain: {
    stone: ['#3b78e0', '#69a2f5', '#98c4fb', '#c4dbf6', '#f9dc9c'],
    touch: ['#ffe39c', '#ffb75c'],
    glow: ['#f4faff', '#a9d0ff', '#ffe9b4'],
    bar: '#5c98f2',
  },
  thunder: {
    stone: ['#5268c4', '#7c92e0', '#aca4ee', '#e6c3c4', '#ffc04f'],
    touch: ['#ffd05c', '#ff8d45'],
    glow: ['#fff3cf', '#c3c8ff', '#ffd27a'],
    bar: '#8b8fe6',
  },
  'thunder-rain': {
    stone: ['#3a54b4', '#5f7ed8', '#8aa8f0', '#a59ae8', '#f7c56c'],
    touch: ['#ffd073', '#ff9550'],
    glow: ['#eef4ff', '#a9bcfb', '#ffdc98'],
    bar: '#6c86e0',
  },
  snow: {
    stone: ['#84b6f5', '#b6d8fd', '#e4f2ff', '#ffffff', '#ffeec4'],
    touch: ['#ffe6a8', '#ffc078'],
    glow: ['#ffffff', '#fff4d2', '#cfe6ff'],
    bar: '#a9cffb',
  },
};

const NIGHT = {
  clear: {
    stone: ['#62cfd0', '#58a2ff', '#4a70f5', '#7a70ff', '#b389ff'],
    touch: ['#a684ff', '#f09bea'],
    glow: ['#ffffff', '#dce8ff', '#b4c9ff'],
    bar: '#6b92ff',
  },
  'partly-cloudy': {
    stone: ['#6cbce4', '#6798fa', '#4566e4', '#6863e6', '#a189f5'],
    touch: ['#a184f8', '#e79bea'],
    glow: ['#ffffff', '#d5e2ff', '#a9c0fb'],
    bar: '#6488f5',
  },
  cloudy: {
    stone: ['#8faadc', '#6586d0', '#3c59b6', '#30459a', '#7b78d2'],
    touch: ['#8f85e4', '#cfa3ec'],
    glow: ['#ffffff', '#cddaf6', '#9db3e6'],
    bar: '#6f8dd6',
  },
  drizzle: {
    stone: ['#7cbdec', '#568de2', '#3763c8', '#2d4a9e', '#6c74d8'],
    touch: ['#8a86ea', '#c9a5f2'],
    glow: ['#ffffff', '#cbdefa', '#94b6ee'],
    bar: '#5f93e6',
  },
  rain: {
    stone: ['#649fee', '#356cd8', '#2349b0', '#1f3a8c', '#5860cc'],
    touch: ['#7c7eec', '#bd9ff5'],
    glow: ['#f6faff', '#bdd2fa', '#80a5ee'],
    bar: '#4c80e6',
  },
  thunder: {
    stone: ['#6b84ea', '#374cb8', '#222f7c', '#43399c', '#9f86ff'],
    touch: ['#9a86ff', '#e0b4ff'],
    glow: ['#ffffff', '#c3ccfb', '#8a98ea'],
    bar: '#6474dc',
  },
  'thunder-rain': {
    stone: ['#5a88ea', '#2c50b4', '#1b2f7a', '#2f358e', '#7a70e2'],
    touch: ['#8580f0', '#c5a6fb'],
    glow: ['#f6f8ff', '#b7c8f8', '#7890e2'],
    bar: '#4c70d2',
  },
  snow: {
    stone: ['#ffffff', '#d8e7ff', '#a4c1fb', '#7694ee', '#b1a2f5'],
    touch: ['#c3b0fb', '#f0c4f2'],
    glow: ['#ffffff', '#ecf3ff', '#c6d8ff'],
    bar: '#a4c1fb',
  },
};

// The warmth of the air slides the swirl toward one end of its colors.
const getLean = (temp) => Math.max(-1, Math.min(1, (temp - 65) / 35)) * 0.2;

// Before the first lookup, a clear night.
export const getMoodColors = (reading) => {
  if (!reading) return { ...NIGHT.clear, lean: 0 };
  const colors = reading.isNight ? NIGHT : DAY;
  return { ...(colors[reading.condition] ?? colors.cloudy), lean: getLean(reading.temp) };
};
