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
  try {
    // Only what the pages load: the mock-up, three.js and the site's public assets.
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!/^\/(mockups\/direction-c|node_modules\/three|public)\//.test(path)) throw new Error('not served');
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
// Localhost only: never reachable from the network.
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const base = `http://127.0.0.1:${server.address().port}/mockups/direction-c/`;

const D = { width: 1440, height: 900 };
const P = { width: 390, height: 844 };
const only = process.argv[2]?.split(',');
const shots0 = [
  ['home-desktop', 'home.html?still', D],
  ['home-desktop-list', 'home.html?nogl', D, true],
  ['home-desktop-controls', 'home.html?still&help', D],
  ['dive-desktop-1', 'home.html?still&dive=0.35', D],
  ['dive-desktop-2', 'home.html?still&dive=0.7', D],
  ['dive-desktop-3', 'home.html?still&dive=1', D],
  ['case-desktop', 'case.html?still', D],
  ['home-phone', 'home.html?still', P],
  ['dive-phone', 'home.html?still&dive=0.7', P],
  ['case-phone', 'case.html?still', P, true],
];

const shots = only ? shots0.filter(([n]) => only.includes(n)) : shots0;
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

// The dive as one strip: the mat, three frames of the camera going down, and the
// case study it lands on.
const strip = ['home-desktop', 'dive-desktop-1', 'dive-desktop-2', 'dive-desktop-3', 'case-desktop'];
const stripFiles = await Promise.all(strip.map((n) => readFile(join(here, 'screens', `${n}.png`)).then(() => true, () => false)));
if ((!only || strip.some((n) => only.includes(n))) && stripFiles.every(Boolean)) {
  const page = await browser.newPage({ viewport: { width: 2000, height: 300 }, deviceScaleFactor: 2 });
  await page.setContent(`<body style="margin:0;background:#05060a;display:flex;gap:10px;padding:10px">${strip
    .map((n) => `<img src="${base}screens/${n}.png" style="width:388px;border-radius:6px">`)
    .join('')}</body>`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: join(here, 'screens', 'dive-strip.png'), fullPage: true });
  console.log('shot dive-strip');
}
await browser.close();
server.close();
