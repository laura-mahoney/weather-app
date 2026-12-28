// SVG paths shared by the page and the share card.
export const CLOUD_OUTLINE =
  'M42 116a38 38 0 0 1-6-75.5A50 50 0 0 1 127 27a40 40 0 0 1 41 27 31.5 31.5 0 0 1-3 62z';

// The round parts of a cloud, back to front: x, y, radius.
export const CLOUD_PUFFS = [
  [168, 85, 32],
  [127, 66, 42],
  [82, 50, 50],
  [38, 78, 39],
];

export const FACE_SHAPES = {
  closedEye: 'M-7 -1Q0 6 7 -1',
  archedEye: 'M-7 3Q0 -7 7 3',
  brow: 'M-6 -13H6',
  openMouth: 'M-8 -2Q0 -4 8 -2Q9 11 0 11Q-9 11 -8 -2',
  tongue: 'M-5 7.5Q0 3 5 7.5Q3 10.5 0 10.5Q-3 10.5 -5 7.5',
  shades: 'M-34 -14H34V-10H31Q31 4 20 4Q8 4 7 -8Q0 -11 -7 -8Q-8 4 -20 4Q-31 4 -31 -10H-34Z',
  glint: 'M-26 -9L-20 -9L-25 -1ZM14 -9L20 -9L15 -1Z',
  sweat: 'M40 -16Q46 -7 40 -5Q34 -7 40 -16Z',
  snooze: 'M34 -10H39L34 -4H39',
};

// Position across and down the disc, then radius, all as fractions of its width.
export const CRATERS = [
  [0.17, 0.33, 0.064],
  [0.26, 0.17, 0.034],
  [0.88, 0.42, 0.074],
  [0.73, 0.86, 0.046],
  [0.7, 0.1, 0.052],
  [0.21, 0.78, 0.05],
];

// A four-pointed sparkle on a bright star.
export const drawGlint = (context, x, y, reach) => {
  const waist = reach * 0.09;
  context.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i];
    context.lineTo(x + dx * reach, y + dy * reach);
    context.lineTo(x + (dx - dy) * waist, y + (dy + dx) * waist);
  }
  context.fill();
};
