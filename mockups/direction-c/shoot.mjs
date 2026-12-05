// Screenshots the Direction C mock-ups into ./screens.
//   node mockups/direction-c/shoot.mjs        (from the repo root)
// Serves the repo root on a local port so the pages can reach node_modules/three
// and public/. Uses software WebGL on purpose, unlike the site: these are stills
// of a design, and a cloud machine has no GPU.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const here = fileURLToPath(new URL('./', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.stl': 'model/stl', '.png': 'image/png' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const base = `http://localhost:${server.address().port}/mockups/direction-c/`;

const shots = [
  ['home-desktop', 'home.html?still', { width: 1440, height: 900 }],
  ['home-desktop-list', 'home.html?nogl', { width: 1440, height: 900 }, true],
  ['case-desktop', 'case.html?still', { width: 1440, height: 900 }],
  ['home-phone', 'home.html?still', { width: 390, height: 844 }],
  ['case-phone', 'case.html?still', { width: 390, height: 844 }, true],
];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, url, viewport, full] of shots) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error(name, e.message));
  page.on('console', (m) => m.type() === 'error' && console.error(name, m.text()));
  await page.goto(base + url);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(here, 'screens', `${name}.png`), fullPage: !!full });
  console.log('shot', name);
  await page.close();
}
await browser.close();
server.close();
