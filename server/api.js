import { UserError } from './errors.js';
import { getCurrent, getForecast } from './forecast.js';
import { nameCoordinates, searchPlaces } from './places.js';
import { suggestPlaces } from './suggest.js';
import { askWizard } from './wizard.js';

const MAX_QUESTION = 300;
const QUESTIONS_PER_HOUR = 30;
const HOUR = 60 * 60 * 1000;

// Keeps one visitor from running up the AI bill. Resets when the server restarts.
const questions = new Map();
const limitQuestions = (visitor) => {
  const now = Date.now();
  for (const [key, { start }] of questions) if (now - start > HOUR) questions.delete(key);
  const entry = questions.get(visitor) ?? { start: now, count: 0 };
  entry.count += 1;
  questions.set(visitor, entry);
  if (entry.count > QUESTIONS_PER_HOUR) {
    throw new UserError(429, 'The Wizard needs a rest. Try again in an hour.');
  }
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
    if (body.length > 5000) throw new UserError(413, 'That is too long.');
  }
  try {
    return JSON.parse(body) ?? {};
  } catch {
    throw new UserError(400, 'That request could not be read.');
  }
};

const routes = {
  'GET /api/places': async (req, params) => searchPlaces((params.get('q') ?? '').slice(0, 100)),

  'GET /api/places/suggest': async (req, params) => suggestPlaces((params.get('q') ?? '').slice(0, 100)),

  'GET /api/places/name': async (req, params) =>
    nameCoordinates(...readCoordinates(params.get('lat'), params.get('lon'))),

  'GET /api/weather': async (req, params) => {
    const forecast = await getForecast(...readCoordinates(params.get('lat'), params.get('lon')));
    return { ...forecast, readings: forecast.readings.slice(0, 5) };
  },

  'GET /api/weather/now': async (req, params) =>
    getCurrent(...readCoordinates(params.get('lat'), params.get('lon'))),

  'POST /api/wizard': async (req) => {
    const { question, unit, place, latitude, longitude } = await readJson(req);
    const coordinates = readCoordinates(latitude, longitude);
    if (typeof question !== 'string' || !question.trim()) throw new UserError(400, 'Ask the Wizard something first.');
    if (question.length > MAX_QUESTION) throw new UserError(400, `Keep it under ${MAX_QUESTION} characters.`);
    limitQuestions(req.socket.remoteAddress);
    const forecast = await getForecast(...coordinates);
    return askWizard({
      question: question.trim(),
      unit: unit === 'C' ? 'C' : 'F',
      place: String(place || forecast.name).slice(0, 100),
      forecast,
    });
  },
};

// Works as Vite middleware in development and inside server/index.js in production.
export const handleApi = async (req, res, next) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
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
