// Draws the big orb as a picture for sharing. Positions on the orb are
// fractions of its width, matching the page's styles.
import { FACES, getMood } from './face';
import { getMoodColors } from './mood';
import { toDegrees } from './units';
import { drawStill } from './stone';
import { CLOUD_OUTLINE, CLOUD_PUFFS, CRATERS, drawGlint, FACE_SHAPES } from './shapes';

export const FORMATS = {
  // Stories cover the top and bottom of the picture with their own buttons.
  story: { label: 'Story', width: 1080, height: 1920, orb: { y: 790, r: 390 }, line: { y: 1420, size: 84, rows: 3 } },
  square: { label: 'Square', width: 1080, height: 1080, orb: { y: 410, r: 295 }, line: { y: 870, size: 64, rows: 2 } },
};

const INK = '#0f0d20';
const FONT = 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif';
const COLORS = ['sky', 'disc', 'text', 'cloud', 'cloud-shade', 'ray', 'shade'];
const AMOUNTS = ['craters', 'sunlight', 'rays', 'air', 'wisps', 'dusk'];

// The page's styles decide the colors for each kind of weather.
export const readPalette = (element) => {
  const styles = getComputedStyle(element);
  const read = (name) => styles.getPropertyValue(`--${name}`).trim();
  return Object.fromEntries([
    ...COLORS.map((name) => [name, read(name)]),
    ...AMOUNTS.map((name) => [name, Number(read(name))]),
  ]);
};

// The same scatter every time, so the picture holds still while a line is typed.
const makeRandom = () => {
  let seed = 7;
  return (min, max) => {
    seed = (seed * 16807) % 2147483647;
    return min + (seed / 2147483647) * (max - min);
  };
};

// Blends two #rrggbb colors, optionally see-through.
const blend = (from, to, amount, alpha = 1) => {
  const channel = (color, i) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * amount));
  return `rgba(${mixed.join(', ')}, ${alpha})`;
};
const fade = (color, alpha) => blend(color, color, 0, alpha);
const addStops = (gradient, stops) => {
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
};

const within = (context, draw) => {
  context.save();
  draw();
  context.restore();
};

const dot = (context, x, y, r) => {
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.fill();
};

const setFont = (context, size, weight, spacing = 0) => {
  context.font = `${weight} ${size}px ${FONT}`;
  if ('letterSpacing' in context) context.letterSpacing = `${size * spacing}px`;
};

// Shrinks the text until it fits.
const drawFitted = (context, text, x, y, size, weight, maxWidth) => {
  setFont(context, size, weight, -0.01);
  const { width } = context.measureText(text);
  if (width > maxWidth) setFont(context, (size * maxWidth) / width, weight, -0.01);
  context.fillText(text, x, y);
};

// The page's daytime sky: deeper overhead, pale at the horizon, with thin clouds.
const drawAir = (context, { width, height }, { air, wisps }) => {
  if (!air) return;
  within(context, () => {
    context.globalAlpha = air;
    const depth = context.createLinearGradient(0, 0, 0, height);
    depth.addColorStop(0, 'rgba(28, 118, 214, 0.34)');
    depth.addColorStop(0.34, 'rgba(70, 160, 235, 0.12)');
    depth.addColorStop(0.62, 'rgba(255, 255, 255, 0.1)');
    depth.addColorStop(1, 'rgba(255, 255, 255, 0.48)');
    context.fillStyle = depth;
    context.fillRect(0, 0, width, height);

    const random = makeRandom();
    const puff = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    puff.addColorStop(0, 'rgba(255, 255, 255, 1)');
    puff.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = puff;
    context.rotate(-0.12);
    for (let band = 0; band < 9; band += 1) {
      const x = random(-0.1, 1) * width;
      const y = random(0.08, 0.95) * height;
      for (let i = 0; i < 16; i += 1) {
        within(context, () => {
          context.globalAlpha = wisps * random(0.05, 0.2);
          context.translate(x + random(-260, 260), y + random(-46, 46));
          context.scale(random(120, 330), random(7, 26));
          dot(context, 0, 0, 1);
        });
      }
    }
  });
};

// The night sky: near black overhead, bluer at the horizon.
const drawDusk = (context, { width, height }, { dusk }) => {
  if (!dusk) return;
  context.fillStyle = addStops(context.createLinearGradient(0, 0, 0, height), [
    [0, `rgba(3, 8, 34, ${0.5 * dusk})`],
    [0.5, 'rgba(3, 8, 34, 0)'],
    [1, `rgba(76, 134, 230, ${0.28 * dusk})`],
  ]);
  context.fillRect(0, 0, width, height);
};

const drawWeather = (context, { width, height }, { condition, isNight }) => {
  const random = makeRandom();
  within(context, () => {
    context.fillStyle = '#fff';
    context.lineCap = 'round';
    if (isNight && (condition === 'clear' || condition === 'partly-cloudy')) {
      for (let i = 0; i < 90; i += 1) {
        const [x, y] = [random(0, width), random(0, height)];
        context.globalAlpha = random(0.25, 0.85);
        dot(context, x, y, random(1.2, 3.6));
        if (i % 9 === 0) {
          context.globalAlpha = 0.9;
          drawGlint(context, x, y, random(12, 24));
        }
      }
    } else if (condition === 'snow') {
      for (let i = 0; i < 110; i += 1) {
        context.globalAlpha = random(0.5, 0.95);
        dot(context, random(0, width), random(0, height), random(4, 10));
      }
    } else if (['rain', 'drizzle', 'thunder-rain'].includes(condition)) {
      const [count, length, slant] = { drizzle: [90, 26, 0.04], rain: [130, 58, 0.14], 'thunder-rain': [170, 72, 0.26] }[condition];
      context.strokeStyle = isNight ? '#cddaff' : '#245cb0';
      context.lineWidth = 3.5;
      for (let i = 0; i < count; i += 1) {
        const x = random(-60, width);
        const y = random(-60, height);
        context.globalAlpha = random(0.18, 0.5);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + length * slant, y + length);
        context.stroke();
      }
    }
  });
};

const drawBolt = (context, orb) => {
  // From the top of the picture to the orb's upper left rim.
  const end = { x: orb.x - orb.r * 0.72, y: orb.y - orb.r * 0.69 };
  const zigzag = [[-0.3, 0], [-0.12, 0.2], [-0.24, 0.27], [-0.02, 0.5], [-0.15, 0.57], [0, 1]];
  const start = Math.min(-10, end.y - orb.r * 0.9);
  within(context, () => {
    context.beginPath();
    zigzag.forEach(([across, down]) => context.lineTo(end.x + across * orb.r, start + (end.y - start) * down));
    context.lineJoin = 'round';
    context.strokeStyle = '#fff';
    context.lineWidth = 9;
    context.shadowColor = '#7aa2ff';
    context.shadowBlur = 40;
    context.stroke();
    context.stroke();
  });
};

const drawGlow = (context, orb, [a, b, c]) => {
  // An even halo, then patches of its other colors.
  context.fillStyle = addStops(context.createRadialGradient(orb.x, orb.y, orb.r * 0.95, orb.x, orb.y, orb.r * 1.5), [
    [0, fade(b, 0.95)],
    [0.35, fade(b, 0.5)],
    [1, fade(c, 0)],
  ]);
  dot(context, orb.x, orb.y, orb.r * 1.5);
  const lights = [a, b, a, c, b, a, b, c];
  lights.forEach((color, i) => {
    const angle = (i / lights.length) * Math.PI * 2;
    const x = orb.x + Math.cos(angle) * orb.r * 0.72;
    const y = orb.y + Math.sin(angle) * orb.r * 0.72;
    const reach = orb.r * 0.72;
    const light = context.createRadialGradient(x, y, 0, x, y, reach);
    light.addColorStop(0, fade(color, 0.7));
    light.addColorStop(0.45, fade(color, 0.35));
    light.addColorStop(1, fade(color, 0));
    context.fillStyle = light;
    dot(context, x, y, reach);
  });
};

const drawRays = (context, orb, palette) => {
  const unit = orb.r / 50;
  within(context, () => {
    context.translate(orb.x, orb.y);
    context.scale(unit, unit);
    context.globalAlpha = palette.rays;
    context.strokeStyle = addStops(context.createLinearGradient(-1.4, 0, 1.4, 0), [
      [0, blend(palette.ray, '#ffffff', 0.5)],
      [0.45, palette.ray],
      [1, blend(palette.ray, '#5a1030', 0.22)],
    ]);
    context.lineWidth = 2.8;
    context.lineCap = 'round';
    for (let i = 0; i < 16; i += 1) {
      context.beginPath();
      context.moveTo(0, -53.5);
      context.lineTo(0, i % 2 ? -55.5 : -59.5);
      context.stroke();
      context.rotate(Math.PI / 8);
    }
  });
};

const drawDisc = (context, orb, palette, colors) => {
  const size = orb.r * 2;
  within(context, () => {
    context.beginPath();
    context.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    context.clip();
    context.translate(orb.x - orb.r, orb.y - orb.r);
    context.fillStyle = palette.disc;
    context.fillRect(0, 0, size, size);
    const stone = drawStill(colors);
    if (stone) context.drawImage(stone, 0, 0, size, size);

    // Round it: the far side falls into shade.
    context.globalAlpha = 0.6;
    const fill = (x, y, reach, stops) => {
      context.fillStyle = addStops(
        context.createRadialGradient(x * size, y * size, 0, x * size, y * size, reach * size),
        stops
      );
      context.fillRect(0, 0, size, size);
    };
    fill(0.34, 0.28, 0.98, [
      [0.34, fade(palette.shade, 0)],
      [0.56, fade(palette.shade, 0.22)],
      [0.8, fade(palette.shade, 0.72)],
    ]);

    context.globalAlpha = palette.craters * 0.6;
    CRATERS.forEach(([x, y, r]) => {
      const edge = [(x - r * 0.7) * size, (y - r * 0.7) * size, (x + r * 0.7) * size, (y + r * 0.7) * size];
      context.fillStyle = addStops(context.createLinearGradient(...edge), [
        [0, fade(INK, 0.32)],
        [1, fade(INK, 0.07)],
      ]);
      dot(context, x * size, y * size, r * size);
      context.strokeStyle = addStops(context.createLinearGradient(...edge), [
        [0.45, 'rgba(255, 255, 255, 0)'],
        [1, 'rgba(255, 255, 255, 0.75)'],
      ]);
      context.lineWidth = 0.007 * size;
      context.stroke();
    });

    context.globalAlpha = palette.sunlight * 0.35;
    const sun = context.createRadialGradient(0.28 * size, 0.16 * size, 0, 0.28 * size, 0.16 * size, 0.62 * size);
    sun.addColorStop(0, '#fff3b0');
    sun.addColorStop(0.43, 'rgba(255, 226, 110, 0.55)');
    sun.addColorStop(1, 'rgba(255, 226, 110, 0)');
    context.fillStyle = sun;
    context.fillRect(0, 0, size, size);

    context.globalAlpha = 1;
    fill(0.3, 0.2, 1.06, [
      [0, 'rgba(255, 255, 255, 0.55)'],
      [0.17, 'rgba(255, 255, 255, 0.16)'],
      [0.38, 'rgba(255, 255, 255, 0)'],
    ]);
    within(context, () => {
      context.translate(0.27 * size, 0.135 * size);
      context.scale(0.15 * size, 0.065 * size);
      context.fillStyle = addStops(context.createRadialGradient(0, 0, 0, 0, 0, 1), [
        [0.3, 'rgba(255, 255, 255, 0.85)'],
        [1, 'rgba(255, 255, 255, 0)'],
      ]);
      dot(context, 0, 0, 1);
    });
    // Light bouncing back along the lower edge.
    fill(0.47, 0.465, 0.55, [
      [0.92, 'rgba(255, 255, 255, 0)'],
      [1, 'rgba(255, 255, 255, 0.4)'],
    ]);
  });
};

// The silver around the stone; stops match the page's .setting.
const METAL = [
  [0, '#f7f8ff'], [0.09, '#9b9fb8'], [0.17, '#e9ebf7'], [0.3, '#70748f'], [0.4, '#c9cce0'], [0.47, '#ffffff'],
  [0.57, '#878ba6'], [0.66, '#dfe1f0'], [0.77, '#7b7f9a'], [0.88, '#ffffff'], [0.95, '#b6b9cf'], [1, '#f7f8ff'],
];
const drawSetting = (context, orb) => {
  const width = orb.r * 0.056;
  within(context, () => {
    const ring = (r, thickness, style) => {
      context.beginPath();
      context.arc(orb.x, orb.y, r, 0, Math.PI * 2);
      context.lineWidth = thickness;
      context.strokeStyle = style;
      context.stroke();
    };
    const start = ((20 - 90) * Math.PI) / 180;
    ring(orb.r * 1.02, width, addStops(context.createConicGradient(start, orb.x, orb.y), METAL));
    ring(orb.r * 1.02 - width / 2, orb.r * 0.007, fade(INK, 0.45));
    ring(orb.r * 1.02 + width / 2, orb.r * 0.005, fade(INK, 0.3));
  });
};

// left and top are fractions of the orb's box.
const drawCloud = (context, orb, palette, left, top, width) => {
  const size = orb.r * 2;
  within(context, () => {
    context.translate(orb.x - orb.r + left * size, orb.y - orb.r + top * size);
    context.scale((width * size) / 200, (width * size) / 200);
    const outline = new Path2D(CLOUD_OUTLINE);
    const [body, dark] = [palette.cloud, palette['cloud-shade']];
    context.fillStyle = body;
    within(context, () => {
      context.shadowColor = blend(palette.shade, INK, 0.55, 0.5);
      context.shadowBlur = size * 0.045;
      context.shadowOffsetX = size * -0.006;
      context.shadowOffsetY = size * 0.024;
      context.fill(outline);
    });
    context.clip(outline);
    CLOUD_PUFFS.forEach(([x, y, r]) => {
      const [lightX, lightY] = [x - r * 0.28, y - r * 0.48];
      context.fillStyle = addStops(context.createRadialGradient(lightX, lightY, 0, lightX, lightY, r * 1.56), [
        [0, blend(body, '#ffffff', 0.45)],
        [0.5, body],
        [1, blend(body, dark, 0.5)],
      ]);
      dot(context, x, y, r);
    });
    context.fillStyle = addStops(context.createLinearGradient(0, 0, 0, 116), [
      [0.45, fade(dark, 0)],
      [1, fade(dark, 0.95)],
    ]);
    context.fill(outline);
  });
};

const drawFace = (context, orb, mood) => {
  const { eyes, mouth } = FACES[mood];
  const size = orb.r * 2;
  const stroke = (shape) => context.stroke(new Path2D(shape));
  const fill = (shape, color) => {
    context.fillStyle = color;
    context.fill(new Path2D(shape));
  };

  within(context, () => {
    // The face is 100 units wide and covers 42% of the orb.
    const unit = (0.42 * size) / 100;
    context.translate(orb.x, orb.y - orb.r + 0.65 * size + 27 * unit);
    context.scale(unit, unit);
    context.strokeStyle = INK;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    [-1, 1].forEach((side) => {
      within(context, () => {
        const blush = mood === 'shiver' ? '#3f86ff' : '#ff5f87';
        context.translate(side * 32, 7);
        context.scale(9, 6);
        context.fillStyle = addStops(context.createRadialGradient(0, 0, 0, 0, 0, 1), [
          [0.4, fade(blush, 0.6)],
          [1, fade(blush, 0)],
        ]);
        context.beginPath();
        context.arc(0, 0, 1, 0, Math.PI * 2);
        context.fill();
      });
      within(context, () => {
        context.translate(side * 20, -5);
        if (eyes === 'closed') stroke(FACE_SHAPES.closedEye);
        else if (eyes === 'arched') stroke(FACE_SHAPES.archedEye);
        else {
          if (mood === 'curious') context.translate(0, -3);
          context.fillStyle = INK;
          context.beginPath();
          context.ellipse(0, 0, 6, 7.5, 0, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = '#fff';
          dot(context, 2, -3, 2.2);
        }
        const tilt = { grumpy: -16, nervous: 16 }[mood];
        if (tilt) {
          if (mood === 'grumpy') context.translate(0, 1);
          context.rotate((side * tilt * Math.PI) / 180);
          stroke(FACE_SHAPES.brow);
        }
      });
    });

    within(context, () => {
      context.translate(0, 7);
      if (mouth === 'open') {
        fill(FACE_SHAPES.openMouth, INK);
        fill(FACE_SHAPES.tongue, '#ff7d92');
      } else {
        stroke(mouth);
      }
    });

    if (mood === 'shades') {
      fill(
        FACE_SHAPES.shades,
        addStops(context.createLinearGradient(0, -14, 0, 4), [[0, INK], [1, '#4a3f8c']])
      );
      fill(FACE_SHAPES.glint, 'rgba(255, 255, 255, 0.35)');
    }
    if (mood === 'hot') fill(FACE_SHAPES.sweat, '#3f9dff');
    if (mood === 'asleep') {
      [[0, 0, 1], [7, -9, 0.7], [15, -19, 0.4]].forEach(([x, y, alpha]) =>
        within(context, () => {
          context.globalAlpha = alpha;
          context.translate(x, y);
          stroke(FACE_SHAPES.snooze);
        })
      );
    }
  });
};

const drawReading = (context, orb, { name, reading, unit }) => {
  const size = orb.r * 2;
  const at = (fraction) => orb.y - orb.r + fraction * size;
  within(context, () => {
    context.fillStyle = INK;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    drawFitted(context, name, orb.x, at(0.145), size * 0.054, 700, size * 0.56);
    const condition = reading.description.charAt(0).toUpperCase() + reading.description.slice(1);
    drawFitted(context, condition, orb.x, at(0.53), size * 0.048, 600, size * 0.8);
    drawFitted(context, `Feels like ${toDegrees(reading.feelsLike, unit)}°`, orb.x, at(0.595), size * 0.035, 400, size * 0.8);

    const temp = String(toDegrees(reading.temp, unit));
    setFont(context, size * 0.32, 800, -0.05);
    context.textBaseline = 'alphabetic';
    const { width } = context.measureText(temp);
    context.fillText(temp, orb.x, at(0.455));
    context.textAlign = 'left';
    setFont(context, size * 0.08, 700);
    context.fillText(`°${unit}`, orb.x + width / 2 + size * 0.012, at(0.283));
  });
};

const wrap = (context, text, maxWidth) =>
  text.split(/\s+/).reduce((rows, word) => {
    const row = rows.length ? `${rows[rows.length - 1]} ${word}` : word;
    if (rows.length && context.measureText(row).width <= maxWidth) return [...rows.slice(0, -1), row];
    return [...rows, word];
  }, []);

const drawLine = (context, format, color, text) => {
  const maxWidth = format.width - 140;
  let { size } = format.line;
  let rows;
  for (; ; size -= 4) {
    setFont(context, size, 800, -0.03);
    rows = wrap(context, text, maxWidth);
    const fits = rows.length <= format.line.rows && rows.every((row) => context.measureText(row).width <= maxWidth);
    if (fits || size <= 28) break;
  }
  // Even out the rows, so no word is left alone on the last one.
  for (let narrower = maxWidth - 20; narrower > 200; narrower -= 20) {
    const next = wrap(context, text, narrower);
    if (next.length > rows.length || next.some((row) => context.measureText(row).width > narrower)) break;
    rows = next;
  }
  const leading = size * 1.08;
  context.fillStyle = color;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  rows.forEach((row, i) =>
    context.fillText(row, format.width / 2, format.line.y + (i - (rows.length - 1) / 2) * leading)
  );
};

const formatTime = ({ time }, timezone) =>
  new Date((time + timezone) * 1000).toLocaleString('en-US', {
    timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

// card is { name, reading, timezone, unit, palette }.
export const drawShareCard = (canvas, card, formatName, line) => {
  const format = FORMATS[formatName];
  const { reading, palette } = card;
  const { width, height } = format;
  const orb = { x: width / 2, ...format.orb };
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  context.fillStyle = palette.sky;
  context.fillRect(0, 0, width, height);
  drawAir(context, format, palette);
  drawDusk(context, format, palette);
  drawWeather(context, format, reading);
  const colors = getMoodColors(reading);
  drawGlow(context, orb, colors.glow);
  if (reading.condition.startsWith('thunder')) drawBolt(context, orb);
  drawRays(context, orb, palette);
  const isCloudy = reading.condition !== 'clear';
  if (isCloudy) drawCloud(context, orb, palette, 0.69, 0.01, 0.46);
  drawDisc(context, orb, palette, colors);
  drawSetting(context, orb);
  if (isCloudy) drawCloud(context, orb, palette, -0.15, 0.723, 0.46);
  if (isCloudy && reading.condition !== 'partly-cloudy') drawCloud(context, orb, palette, 0.76, 0.701, 0.36);
  drawFace(context, orb, getMood(reading));
  drawReading(context, orb, card);

  if (line.trim()) drawLine(context, format, palette.text, line.trim());

  context.fillStyle = palette.text;
  context.textBaseline = 'middle';
  const time = formatTime(reading, card.timezone);
  if (formatName === 'story') {
    context.textAlign = 'center';
    setFont(context, 64, 800, -0.04);
    context.fillText('Weather Wizard', width / 2, 250);
    setFont(context, 36, 500);
    context.fillText(time, width / 2, 1620);
  } else {
    context.textAlign = 'left';
    setFont(context, 40, 800, -0.04);
    context.fillText('Weather Wizard', 64, 1010);
    context.textAlign = 'right';
    setFont(context, 30, 500);
    context.fillText(time, width - 64, 1011);
  }
};
