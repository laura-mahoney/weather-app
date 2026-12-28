import { useEffect, useRef } from 'react';
import { createStone, toLight } from '../lib/stone';

// Soft color needs few pixels; the browser smooths it up to full size.
const SIZE = 320;

// The moving inside of the mood ring. It warms where it is touched, then cools.
// Each lookup turns it through all of its colors once.
const Stone = ({ colors, lookups, isPreviewing }) => {
  const canvasRef = useRef(null);
  const target = useRef(null);

  useEffect(() => {
    const { stone, touch, lean } = colors;
    target.current = { stone: toLight(stone), touch: toLight(touch), lean, lookups, isPreviewing };
  }, [colors, lookups, isPreviewing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const draw = createStone(canvas);
    if (!draw) {
      canvas.hidden = true;
      return undefined;
    }
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touch = { x: 0, y: 0, isOver: false, heat: 0 };
    const shown = {
      stone: [...target.current.stone],
      touch: [...target.current.touch],
      lean: target.current.lean,
      turn: target.current.lookups,
    };
    let time = 20;
    let last = performance.now();
    let frame;

    const handleMove = ({ clientX, clientY }) => {
      const box = canvas.getBoundingClientRect();
      const x = ((clientX - box.left) / box.width) * 2 - 1;
      const y = 1 - ((clientY - box.top) / box.height) * 2;
      const isOver = Math.hypot(x, y) < 1;
      // A cold stone warms right under the finger; a warm one trails behind it.
      if (isOver && touch.heat < 0.05) Object.assign(touch, { atX: x, atY: y });
      if (isOver) Object.assign(touch, { x, y });
      touch.isOver = isOver;
    };
    const handleLeave = () => {
      touch.isOver = false;
    };

    const tick = (now) => {
      const step = Math.min((now - last) / 1000, 0.1);
      last = now;
      const ease = (rate) => (isStill.matches ? 1 : 1 - Math.exp(-step * rate));
      const { stone, touch: warm, lean, lookups: turn, isPreviewing: isQuick } = target.current;
      const rate = isQuick ? 6 : 1.4;
      // Some colors change ahead of others, so new weather seeps in.
      stone.forEach((value, i) => {
        shown.stone[i] += (value - shown.stone[i]) * ease(rate * (1.3 - 0.15 * Math.floor(i / 3)));
      });
      warm.forEach((value, i) => {
        shown.touch[i] += (value - shown.touch[i]) * ease(rate);
      });
      shown.lean += (lean - shown.lean) * ease(rate);
      shown.turn += (turn - shown.turn) * ease(1.4);
      touch.heat += ((touch.isOver ? 1 : 0) - touch.heat) * ease(touch.isOver ? 1.8 : 0.6);
      touch.atX = (touch.atX ?? 0) + (touch.x - (touch.atX ?? 0)) * ease(4);
      touch.atY = (touch.atY ?? 0) + (touch.y - (touch.atY ?? 0)) * ease(4);
      if (!isStill.matches) time += step;
      draw({
        ...shown,
        time,
        heat: touch.heat,
        finger: [touch.atX, touch.atY],
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleMove, { passive: true });
    const handleUp = (e) => e.pointerType !== 'mouse' && handleLeave();
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleLeave);
    document.documentElement.addEventListener('pointerleave', handleLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleLeave);
      document.documentElement.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="stone" width={SIZE} height={SIZE} />;
};

export default Stone;
