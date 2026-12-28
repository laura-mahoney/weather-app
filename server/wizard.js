import Anthropic from '@anthropic-ai/sdk';
import { env } from './env.js';
import { UserError } from './errors.js';

const MODEL = 'claude-haiku-5-5';

const SYSTEM = `You are the Weather Wizard, the voice of a weather website. People tell you their plans or ask about the weather, and you tell them what to do about it.

Answer from the forecast in the message, and only that. Readings are hourly for the first day, then three hours apart, so be honest about timing between them. If the question is about a time or place the forecast does not cover, say so. If it has nothing to do with weather or plans, steer back to the weather in one friendly sentence.

Lead with the advice, then the one reason from the forecast that matters most. Use one or two short sentences, 35 words at most, in plain text with no markdown. If they don't say when, assume the next few hours and leave out other days. People can't reply to you, so never ask a question or invite them to tell you more. Give temperatures in the forecast's unit. Be warm, with a light touch of wizard; useful comes first. For dangerous weather, drop the act and tell people to check official local alerts.`;

const formatTime = (time, timezone) =>
  new Date((time + timezone) * 1000).toLocaleString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

// Readings are kept in °F.
const toDegrees = (temp, unit) => Math.round(unit === 'C' ? ((temp - 32) * 5) / 9 : temp);

const describe = (reading, timezone, unit) =>
  [
    `${formatTime(reading.time, timezone)}: ${toDegrees(reading.temp, unit)}°${unit}`,
    `feels like ${toDegrees(reading.feelsLike, unit)}°${unit}`,
    reading.description,
    `wind ${Math.round(reading.wind)} mph`,
    reading.rainChance === null ? null : `${reading.rainChance}% chance of rain or snow`,
  ]
    .filter(Boolean)
    .join(', ');

// Every hour for the first day, then every third hour with the highest chance
// of rain among the three. Keeps each question short, and so cheap.
const trim = (readings) => {
  const day = readings.slice(0, 24);
  const rest = readings.slice(24);
  const thirds = rest
    .filter((_, i) => i % 3 === 0)
    .map((reading, i) => ({
      ...reading,
      rainChance: Math.max(...rest.slice(i * 3, i * 3 + 3).map(({ rainChance }) => rainChance ?? 0)),
    }));
  return [...day, ...thirds];
};

const sampleAnswer = ({ readings }, unit) => {
  const hours = readings.slice(0, 13);
  const temps = hours.map(({ temp }) => toDegrees(temp, unit));
  const rain = Math.max(...hours.map(({ rainChance }) => rainChance ?? 0));
  return `The next 12 hours run from ${Math.min(...temps)}° to ${Math.max(...temps)}°${unit}, with ${rain ? `up to a ${rain}% chance of rain` : 'no rain expected'}. Once the Wizard is connected, you'll get an answer to your own question here.`;
};

export const askWizard = async ({ question, unit, place, forecast }) => {
  const apiKey = env('ANTHROPIC_API_KEY');
  if (!apiKey) return { answer: sampleAnswer(forecast, unit), isSample: true };

  const [now, ...later] = forecast.readings;
  const lines = trim(later).map((reading) => describe(reading, forecast.timezone, unit)).join('\n');
  const client = new Anthropic({ apiKey, timeout: 45_000, maxRetries: 1 });

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: 'medium' },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `<forecast place=${JSON.stringify(place)}>\nNow, ${describe(now, forecast.timezone, unit)}\n${lines}\n</forecast>\n\n<question>\n${question}\n</question>`,
        },
      ],
    });
    const answer = response.content
      .filter(({ type }) => type === 'text')
      .map(({ text }) => text)
      .join('')
      .trim();
    if (response.stop_reason === 'refusal' || !answer) {
      throw new UserError(422, "The Wizard can't answer that one. Try asking about your plans.");
    }
    return { answer, isSample: false };
  } catch (error) {
    if (error instanceof UserError) throw error;
    console.error('Ask the Wizard failed:', error.message);
    if (error instanceof Anthropic.AuthenticationError) {
      throw new UserError(503, 'The Wizard did not accept the key. Check ANTHROPIC_API_KEY in .env.');
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new UserError(429, 'The Wizard is busy. Try again in a minute.');
    }
    throw new UserError(502, 'The Wizard is not answering right now. Try again in a moment.');
  }
};
