import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { calculate } from './core/math.js';

const assets = new Map([
  ['/', ['web/index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['web/style.css', 'text/css']],
  ['/app.js', ['web/app.js', 'text/javascript']],
  ['/core/calculator.js', ['core/calculator.js', 'text/javascript']],
  ['/landscape.svg', ['web/landscape.svg', 'image/svg+xml']],
  ...['latin', 'cyrillic'].map(lang => [
    '/' + lang + '.woff2',
    ['../node_modules/@fontsource-variable/manrope/files/manrope-' + lang + '-wght-normal.woff2', 'font/woff2'],
  ]),
]);

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function api(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'Використайте POST' });
  }
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return json(res, 415, { error: 'Очікується JSON' });
  }
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) return json(res, 413, { error: 'Запит завеликий' });
  }
  try {
    return json(res, 200, { result: calculate(JSON.parse(body)) });
  } catch (error) {
    if (error instanceof SyntaxError) return json(res, 400, { error: 'Некоректний JSON' });
    if (error instanceof TypeError) return json(res, 400, { error: error.message });
    if (error instanceof RangeError) return json(res, 422, { error: error.message });
    throw error;
  }
}

export function createApp() {
  return createServer(async (req, res) => {
    try {
      const path = req.url.split('?')[0];
      if (path === '/api/calculate') return await api(req, res);
      const asset = assets.get(path);
      if (!asset || req.method !== 'GET') return json(res, 404, { error: 'Не знайдено' });
      const data = await readFile(new URL(asset[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': asset[1] });
      res.end(data);
    } catch {
      json(res, 500, { error: 'Внутрішня помилка' });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
