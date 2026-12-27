import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Read on every call, so a key pasted into .env works without a restart.
export const env = (name) => {
  if (process.env[name]) return process.env[name];
  try {
    return parseEnv(readFileSync('.env', 'utf8'))[name];
  } catch {
    return undefined;
  }
};
