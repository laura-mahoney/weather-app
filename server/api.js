import { WEATHER } from '../shared/conditions.js';
import { env } from './env.js';
import { UserError } from './errors.js';
import { nameSpot } from './nameSpot.js';
import { askWizard } from './wizard.js';

const MAX_QUESTION = 300;
const QUESTIONS_PER_HOUR = 10;
const QUESTIONS_PER_DAY = 200; // For the whole site
const MOST_READINGS = 200;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// A host passes visitors through its own proxies, so every request seems to come
// from the host. Each proxy adds the address it saw to the end of
// X-Forwarded-For; anything before those could be made up by the visitor.
// Render's last proxy changes from one request to the next, but Cloudflare,
// which sits in front of Render, always sets the visitor's address itself.
const getVisitor = (req) => {
  if (env('RENDER') && req.headers['cf-connecting-ip']) return req.headers['cf-connecting-ip'];
  const proxies = Number(env('PROXY_COUNT')) || 0;
  const forwarded = (req.headers['x-forwarded-for'] ?? '').split(',').map((address) => address.trim());
  return (proxies > 0 && forwarded.at(-proxies)) || req.socket.remoteAddress;
};

// Keeps the AI bill small. Both counts reset when the server restarts.
const questions = new Map();
let today = { start: 0, count: 0 };
const limitQuestions = (visitor) => {
  const now = Date.now();
  for (const [key, { start }] of questions) if (now - start > HOUR) questions.delete(key);
  const entry = questions.get(visitor) ?? { start: now, count: 0 };
  entry.count += 1;
  questions.set(visitor, entry);
  if (entry.count > QUESTIONS_PER_HOUR) {
    throw new UserError(429, 'The Wizard needs a rest. Try again in an hour.');
  }
  if (now - today.start > DAY) today = { start: now, count: 0 };
  if (today.count >= QUESTIONS_PER_DAY) {
    throw new UserError(429, 'The Wizard has answered all of today\'s questions. Try again tomorrow.');
  }
  today.count += 1;
};

const readCoordinates = (latitude, longitude) => {
  const valid = (value, limit) =>
    value !== null && value !== undefined && String(value).trim() !== '' && Math.abs(Number(value)) <= limit;
  if (!valid(latitude, 90) || !valid(longitude, 180)) throw new UserError(400, 'Those coordinates are not valid.');
  return [Number(latitude), Number(longitude)];
};

const readJson = async (req) => {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 20_000) throw new UserError(413, 'That is too long.');
  }
  try {
    return JSON.parse(body) ?? {};
  } catch {
    throw new UserError(400, 'That request could not be read.');
  }
};

// The forecast comes from the visitor's browser, so take only numbers that make
// sense, and never any text that could speak to the Wizard.
const isBetween = (value, low, high) => typeof value === 'number' && value >= low && value <= high;
const readForecast = (timezone, readings) => {
  const isValid =
    isBetween(timezone, -86_400, 86_400) &&
    Array.isArray(readings) &&
    readings.length > 0 &&
    readings.length <= MOST_READINGS &&
    readings.every(
      (reading) =>
        Array.isArray(reading) &&
        isBetween(reading[0], 0, 1e11) &&
        isBetween(reading[1], -200, 200) &&
        isBetween(reading[2], -200, 200) &&
        isBetween(reading[3], 0, 99) &&
        isBetween(reading[4], 0, 500) &&
        (reading[5] === null || isBetween(reading[5], 0, 100))
    );
  if (!isValid) throw new UserError(400, 'That forecast could not be read. Refresh the page and try again.');
  return {
    timezone,
    readings: readings.map(([time, temp, feelsLike, code, wind, rainChance]) => ({
      time,
      temp,
      feelsLike,
      description: WEATHER[code]?.[1] ?? 'cloudy',
      wind,
      rainChance,
    })),
  };
};

const routes = {
  'GET /api/places/name': async (req, params) =>
    nameSpot(...readCoordinates(params.get('lat'), params.get('lon'))),

  'POST /api/wizard': async (req) => {
    const { question, unit, place, timezone, readings } = await readJson(req);
    if (typeof question !== 'string' || !question.trim()) throw new UserError(400, 'Ask the Wizard something first.');
    if (question.length > MAX_QUESTION) throw new UserError(400, `Keep it under ${MAX_QUESTION} characters.`);
    const forecast = readForecast(timezone, readings);
    limitQuestions(getVisitor(req));
    return askWizard({
      question: question.trim(),
      unit: unit === 'C' ? 'C' : 'F',
      place: String(place || 'an unnamed spot').slice(0, 100),
      forecast,
    });
  },
};

// Works as Vite middleware in development and inside server/index.js in production.
export const handleApi = async (req, res, next) => {
  // Bots ask for addresses that can't be read, such as "//".
  const url = URL.parse(req.url, 'http://localhost');
  if (!url) return res.writeHead(400).end();
  const { pathname, searchParams } = url;
  if (!pathname.startsWith('/api/')) return next();

  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };

  const route = routes[`${req.method} ${pathname}`];
  if (!route) return send(404, { error: 'Not found' });
  try {
    send(200, await route(req, searchParams));
  } catch (error) {
    if (error instanceof UserError) return send(error.status, { error: error.message });
    console.error(error);
    send(500, { error: 'Something went wrong. Try again in a moment.' });
  }
};
