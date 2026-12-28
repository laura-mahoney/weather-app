// Production server: the built site plus the API. Run `npm run build` first.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { handleApi } from './api.js';

const DIST = resolve('dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const serveFile = (req, res) => {
  let path;
  try {
    path = resolve(join(DIST, decodeURIComponent(new URL(req.url, 'http://localhost').pathname)));
  } catch {
    res.writeHead(400).end();
    return;
  }
  const isFile = path.startsWith(DIST + sep) && existsSync(path) && statSync(path).isFile();
  const file = isFile ? path : join(DIST, 'index.html');
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    // Files in assets get a new name whenever they change.
    'Cache-Control': file.startsWith(join(DIST, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res);
};

const port = process.env.PORT || 3000;
createServer((req, res) => handleApi(req, res, () => serveFile(req, res))).listen(port, () => {
  console.log(`Weather Wizard is running at http://localhost:${port}`);
});
