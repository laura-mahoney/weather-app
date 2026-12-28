// Draws the moving weather on a canvas behind the page. Amounts ease toward
// their targets, so rain gathers and clears instead of switching on and off.
import { drawGlint } from './shapes';

const DRY = { drops: 0, flakes: 0, storm: false };
const SCENES = {
  drizzle: { ...DRY, drops: 200, speed: 300, length: 10, width: 1.3, slant: 0.04 },
  rain: { ...DRY, drops: 300, speed: 880, length: 24, width: 1.6, slant: 0.14 },
  'thunder-rain': { ...DRY, drops: 430, speed: 1120, length: 30, width: 1.9, slant: 0.26, storm: true },
  thunder: { ...DRY, storm: true },
  snow: { ...DRY, flakes: 150 },
};
// Stars stay faint behind these.
const TEXT = 'h1 span, .intro, .card, .credits';
const STARS = { clear: 1, 'partly-cloudy': 0.6, resting: 0.8 };

const MAX_PARTICLES = 700;
const DEPTHS = [0.55, 0.78, 1];
const NIGHT_RAIN = [205, 218, 255];
const DAY_RAIN = [36, 92, 176];

const random = (min, max) => min + Math.random() * (max - min);
const mix = (from, to, amount) => from + (to - from) * amount;

const makeBolt = (from, to) => {
  const steps = 13;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  const main = Array.from({ length: steps + 1 }, (_, i) => {
    const along = i / steps;
    // Jagged in the middle, pinned at both ends.
    const offset = random(-1, 1) * distance * 0.07 * Math.sin(Math.PI * along);
    return { x: from.x + dx * along - (dy / distance) * offset, y: from.y + dy * along + (dx / distance) * offset };
  });
  const branches = [4, 7, 9].map((start) => {
    let { x, y } = main[start];
    const lean = random(-1, 1);
    return [
      { x, y },
      ...Array.from({ length: 4 }, () => {
        x += (lean + random(-0.5, 0.5)) * distance * 0.06;
        y += random(0.03, 0.07) * distance;
        return { x, y };
      }),
    ];
  });
  return { main, branches };
};

export const createScene = (canvas, orb, onStrike) => {
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let target = DRY;
  let targetStars = STARS.resting;
  let targetDay = 0;
  let frame = null;
  let last = 0;
  let elapsed = 0;
  let nextStrike = Infinity;
  let bolt = null;
  let splashes = [];
  let textBoxes = [];
  let nextTextCheck = 0;

  const now = { drops: 0, speed: 0, length: 0, width: 0, slant: 0, flakes: 0, stars: 0, day: 0 };
  const makePool = () =>
    Array.from({ length: MAX_PARTICLES }, (_, i) => ({
      live: false, x: 0, y: 0, depth: DEPTHS[i % DEPTHS.length], phase: random(0, Math.PI * 2),
    }));
  const drops = makePool();
  const flakes = makePool();
  // Stored as fractions, so they stay spread out when the page resizes.
  const stars = Array.from({ length: 130 }, (_, i) => ({
    x: Math.random(), y: Math.random(), size: random(0.8, 2.1), phase: random(0, Math.PI * 2), rate: random(0.7, 2.2),
    // A few bright ones sparkle.
    glint: i % 9 === 0 ? random(8, 15) : 0,
  }));

  const density = () => Math.min(1.6, Math.max(0.4, (width * height) / (1280 * 800)));

  const getOrb = () => {
    const page = canvas.getBoundingClientRect();
    const box = orb.getBoundingClientRect();
    return { x: box.left - page.left + box.width / 2, y: box.top - page.top + box.height / 2, r: box.width / 2 };
  };

  const splash = (circle, x) => {
    if (splashes.length > 260) return;
    const angle = Math.acos(Math.max(-1, Math.min(1, (x - circle.x) / circle.r)));
    const nx = Math.cos(angle);
    const ny = -Math.sin(angle);
    for (let i = 0; i < 2; i += 1) {
      const power = random(50, 130) * (0.4 + now.speed / 1100);
      splashes.push({
        x: circle.x + nx * (circle.r + 1),
        y: circle.y + ny * (circle.r + 1),
        vx: nx * power + random(-45, 45),
        vy: ny * power - random(10, 50),
        life: random(0.25, 0.45),
        age: 0,
      });
    }
  };

  // Where the page has words. Checked now and then, since it changes slowly.
  const findText = () => {
    if (elapsed < nextTextCheck) return;
    nextTextCheck = elapsed + 0.5;
    const page = canvas.getBoundingClientRect();
    textBoxes = [...canvas.closest('.container').querySelectorAll(TEXT)].map((element) => {
      const box = element.getBoundingClientRect();
      return {
        left: box.left - page.left - 6, right: box.right - page.left + 6,
        top: box.top - page.top - 4, bottom: box.bottom - page.top + 4,
      };
    });
  };

  const drawStars = () => {
    if (now.stars < 0.01) return;
    findText();
    context.fillStyle = '#fff';
    stars.forEach(({ x, y, size, phase, rate, glint }) => {
      // Mostly steady with quick bright moments, at a different time for each.
      const wave = 0.5 + 0.3 * Math.sin(elapsed * rate + phase) + 0.2 * Math.sin(elapsed * rate * 2.7 + phase * 3);
      const shine = wave ** 3;
      const isBehindText = textBoxes.some(
        ({ left, right, top, bottom }) => x * width > left && x * width < right && y * height > top && y * height < bottom
      );
      context.globalAlpha = now.stars * (0.38 + 0.62 * shine) * (isBehindText ? 0.25 : 1);
      if (glint && !isBehindText && shine > 0.12) drawGlint(context, x * width, y * height, glint * (0.4 + shine));
      context.beginPath();
      context.arc(x * width, y * height, size, 0, Math.PI * 2);
      context.fill();
    });
  };

  const drawRain = (dt, circle, color) => {
    const count = Math.min(MAX_PARTICLES, now.drops * density());
    const lines = DEPTHS.map(() => []);
    drops.forEach((drop, i) => {
      if (!drop.live) {
        if (i >= count) return;
        drop.live = true;
        drop.x = random(-now.slant * height, width);
        drop.y = -random(0, height * 0.6);
      }
      const speed = now.speed * drop.depth;
      drop.y += speed * dt;
      drop.x += speed * now.slant * dt;

      // Rain breaks on the orb and leaves the space beneath it dry.
      const hitsOrb = drop.y < circle.y && Math.hypot(drop.x - circle.x, drop.y - circle.y) < circle.r;
      if (hitsOrb) splash(circle, drop.x);
      if (hitsOrb || drop.y > height + 40) {
        drop.live = i < count;
        drop.x = random(-now.slant * height, width);
        drop.y = -random(10, 80);
        return;
      }
      lines[i % DEPTHS.length].push(drop);
    });

    context.strokeStyle = color;
    context.lineCap = 'round';
    lines.forEach((layer, i) => {
      const depth = DEPTHS[i];
      const length = now.length * depth;
      context.globalAlpha = mix(0.42, 0.55, now.day) * depth;
      context.lineWidth = now.width * depth;
      context.beginPath();
      layer.forEach(({ x, y }) => {
        context.moveTo(x, y);
        context.lineTo(x - length * now.slant, y - length);
      });
      context.stroke();
    });
  };

  const drawSplashes = (dt, color) => {
    context.fillStyle = color;
    splashes = splashes.filter((drop) => {
      drop.age += dt;
      drop.vy += 620 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (drop.age > drop.life) return false;
      context.globalAlpha = 0.85 * (1 - drop.age / drop.life);
      context.beginPath();
      context.arc(drop.x, drop.y, 1.5, 0, Math.PI * 2);
      context.fill();
      return true;
    });
  };

  const drawSnow = (dt) => {
    const count = Math.min(MAX_PARTICLES, now.flakes * density());
    context.fillStyle = '#fff';
    flakes.forEach((flake, i) => {
      if (!flake.live) {
        if (i >= count) return;
        flake.live = true;
        flake.fade = 1;
        flake.x = random(0, width);
        flake.y = -random(0, height);
      }
      // Leftover flakes melt instead of falling through the next weather.
      if (i >= count) {
        flake.fade -= dt / 2.5;
        if (flake.fade <= 0) {
          flake.live = false;
          return;
        }
      }
      flake.y += 62 * flake.depth * dt;
      if (flake.y > height + 10) {
        flake.live = i < count;
        flake.x = random(0, width);
        flake.y = -10;
      }
      context.globalAlpha = 0.95 * flake.depth * flake.fade;
      context.beginPath();
      context.arc(flake.x + Math.sin(elapsed * 0.8 + flake.phase) * 16, flake.y, 3.4 * flake.depth, 0, Math.PI * 2);
      context.fill();
    });
  };

  const strike = (circle) => {
    // Starts at the top of the page and lands on the orb's upper rim.
    const hasRoomRight = width - circle.x > circle.r * 1.5;
    const side = hasRoomRight && Math.random() < 0.5 ? 1 : -1;
    const angle = random(0.15, 0.7);
    const to = { x: circle.x + side * Math.cos(angle) * circle.r, y: circle.y - Math.sin(angle) * circle.r };
    const from = {
      x: Math.min(width - 12, Math.max(12, to.x + side * random(0.1, 1) * circle.r)),
      y: -10,
    };
    bolt = { ...makeBolt(from, to), age: 0, life: 0.7 };
  };

  const traceLine = ([first, ...rest]) => {
    context.moveTo(first.x, first.y);
    rest.forEach(({ x, y }) => context.lineTo(x, y));
  };

  // One soft flash per strike, several seconds apart: never a strobe.
  const drawLightning = (dt, circle) => {
    if (target.storm && elapsed > nextStrike) {
      strike(circle);
      onStrike?.();
      nextStrike = elapsed + random(3.5, 7);
    }
    if (!bolt) return;
    bolt.age += dt;
    const strength = Math.max(0, 1 - bolt.age / bolt.life) ** 1.6;
    orb.style.setProperty('--flash', strength.toFixed(3));
    if (strength === 0) {
      bolt = null;
      return;
    }
    context.globalAlpha = strength * 0.2;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);

    context.lineJoin = 'round';
    context.lineCap = 'round';
    [
      ['#3b6dff', 13, 0.28],
      ['#7aa2ff', 7, 0.6],
      ['#fffbe0', 2.8, 1],
    ].forEach(([color, size, alpha]) => {
      context.strokeStyle = color;
      context.globalAlpha = strength * alpha;
      context.lineWidth = size;
      context.beginPath();
      traceLine(bolt.main);
      context.stroke();
      context.lineWidth = size * 0.5;
      context.beginPath();
      bolt.branches.forEach(traceLine);
      context.stroke();
    });
  };

  const render = (dt) => {
    const circle = getOrb();
    const color = `rgb(${NIGHT_RAIN.map((value, i) => Math.round(mix(value, DAY_RAIN[i], now.day))).join(' ')})`;
    context.clearRect(0, 0, width, height);
    drawStars();
    drawSnow(dt);
    drawRain(dt, circle, color);
    drawSplashes(dt, color);
    if (!reducedMotion.matches) drawLightning(dt, circle);
    context.globalAlpha = 1;
  };

  const ease = (dt) => {
    const slow = 1 - Math.exp(-dt / 1.3);
    // Starting from dry, the first drops should already fall at the right speed.
    const shape = now.drops < 1 ? 1 : slow;
    now.drops = mix(now.drops, target.drops, slow);
    now.flakes = mix(now.flakes, target.flakes, slow);
    now.stars = mix(now.stars, targetStars, slow);
    now.day = mix(now.day, targetDay, slow);
    if (target.drops > 0) {
      ['speed', 'length', 'width', 'slant'].forEach((key) => {
        now[key] = mix(now[key], target[key], shape);
      });
    }
    if (target.drops === 0 && now.drops < 1) now.drops = 0;
    if (target.flakes === 0 && now.flakes < 1) now.flakes = 0;
    if (targetStars === 0 && now.stars < 0.01) now.stars = 0;
  };

  const isBusy = () =>
    target !== DRY || targetStars > 0 || now.stars > 0 || bolt || splashes.length > 0 ||
    drops.some(({ live }) => live) || flakes.some(({ live }) => live);

  const tick = (time) => {
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    elapsed += dt;
    ease(dt);
    render(dt);
    // Nothing left to move: rest until the weather changes.
    frame = isBusy() ? requestAnimationFrame(tick) : null;
  };

  // With reduced motion, show one still picture of the weather instead.
  const drawStill = () => {
    Object.assign(now, { speed: 0, length: 0, width: 0, slant: 0 }, target, { stars: targetStars, day: targetDay });
    splashes = [];
    bolt = null;
    orb.style.setProperty('--flash', 0);
    [[drops, now.drops], [flakes, now.flakes]].forEach(([pool, amount]) => {
      pool.forEach((item, i) => {
        item.live = i < amount * density();
        item.x = random(0, width);
        item.y = random(0, height);
      });
    });
    render(0);
  };

  const wake = () => {
    if (reducedMotion.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      drawStill();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const resizer = new ResizeObserver(() => {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    nextTextCheck = 0;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    wake();
  });
  resizer.observe(canvas);
  reducedMotion.addEventListener('change', wake);

  return {
    setWeather: (condition, isNight) => {
      const wasStorm = target.storm;
      target = SCENES[condition] ?? DRY;
      targetStars = isNight ? STARS[condition ?? 'resting'] ?? 0 : 0;
      targetDay = isNight ? 0 : 1;
      if (target.storm && !wasStorm) nextStrike = elapsed + 1.8;
      wake();
    },
    destroy: () => {
      if (frame) cancelAnimationFrame(frame);
      resizer.disconnect();
      reducedMotion.removeEventListener('change', wake);
    },
  };
};
