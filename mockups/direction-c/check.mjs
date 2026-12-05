// Exercises the mock-up's controls in a real (software-rendered) browser:
//   node mockups/direction-c/check.mjs        (from the repo root)
// Rolling with the keys, a flick and a bounce, Tab and Enter, Back to start,
// Pause, and the dive landing on the case study.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  try {
    // Only what the pages load: the mock-up, three.js and the site's public assets.
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!/^\/(mockups\/direction-c|node_modules\/three|public)\//.test(path)) throw new Error('not served');
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
// Localhost only: never reachable from the network.
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const base = `http://127.0.0.1:${server.address().port}/mockups/direction-c/`;

let failed = 0;
const ok = (cond, what) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);
  if (!cond) failed++;
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(base + 'home.html');
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const ball = () => page.evaluate(() => [Number(document.querySelector('[data-x]').textContent), Number(document.querySelector('[data-y]').textContent)]);
const card = () => page.evaluate(() => (document.querySelector('[data-card]').hidden ? null : document.querySelector('[data-card] h2')?.textContent));

await page.waitForTimeout(500);
const b0 = await ball();
ok((await card()) === 'Foot scanner for custom orthotics', 'opens parked at the foot scanner');

await page.mouse.move(700, 450);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(700);
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(1500);
const b1 = await ball();
ok(Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) > 30, `arrow key rolls the ball (${b0} → ${b1})`);
const b1b = await ball();
await page.waitForTimeout(800);
const b2 = await ball();
ok(Math.hypot(b2[0] - b1b[0], b2[1] - b1b[1]) < 30, 'it slows down and stops by itself');

// A hard flick: drag the handle fast and let go.
const g = await page.locator('[data-grab]').boundingBox();
const cx = g.x + g.width / 2, cy = g.y + g.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
for (let i = 1; i <= 6; i++) await page.mouse.move(cx + i * 40, cy + i * 8);
await page.mouse.up();
await page.waitForTimeout(2500);
const b3 = await ball();
ok(Math.hypot(b3[0] - b2[0], b3[1] - b2[1]) > 100, `a flick sends it rolling (${b2} → ${b3})`);
ok(b3[0] >= 33 && b3[0] <= 1367 && b3[1] >= 33 && b3[1] <= 867, 'and it stays on the mat');

// Drag, then hold still before letting go: that places the ball; it shouldn't fly.
const g2 = await page.locator('[data-grab]').boundingBox();
const hx = g2.x + g2.width / 2, hy = g2.y + g2.height / 2;
await page.mouse.move(hx, hy);
await page.mouse.down();
for (let i = 1; i <= 6; i++) await page.mouse.move(hx - i * 25, hy);
await page.waitForTimeout(400);
const placed = await ball();
await page.mouse.up();
await page.waitForTimeout(1200);
const after = await ball();
ok(Math.hypot(after[0] - placed[0], after[1] - placed[1]) < 15, `a drag held still before release places the ball (${placed} → ${after})`);

// A key held through Pause must not keep rolling the ball after Play.
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(150);
await page.getByRole('button', { name: 'Pause motion' }).click();
await page.keyboard.up('ArrowUp');
await page.getByRole('button', { name: 'Play motion' }).click();
await page.waitForTimeout(2000);
const s1 = await ball();
await page.waitForTimeout(800);
const s2 = await ball();
ok(Math.hypot(s2[0] - s1[0], s2[1] - s1[1]) < 5, `no stuck key after Pause and Play (${s1} → ${s2})`);

await page.getByRole('button', { name: 'Back to start' }).first().click();
await page.waitForTimeout(300);
ok(String(await ball()) === '780,490', 'Back to start puts the ball on the start mark');

// Tab to a pin rolls there; Enter on it opens it.
await page.locator('.pin').nth(1).focus();
await page.keyboard.press('Shift+Tab');
await page.keyboard.press('Tab');
await page.waitForTimeout(2500);
ok((await card()) === 'Build log', 'Tab to a pin rolls the ball to that station');

await page.getByRole('button', { name: 'Pause motion' }).click();
await page.locator('.pin').nth(0).click();
await page.waitForTimeout(200);
ok((await card()) === 'Foot scanner for custom orthotics', 'paused, a click jumps straight to the station');
await page.getByRole('button', { name: 'Play motion' }).click();

// Opening the foot scanner dives, then lands on the case study.
await page.locator('[data-card] a.open').click();
await page.waitForTimeout(300);
await page.keyboard.press('Enter'); // a second open mid-dive must not restart it
await page.waitForTimeout(300);
const mid = await page.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue('--dive')));
ok(mid > 0.1 && mid < 1, `the dive is under way (${mid})`);
await page.waitForURL(/case\.html/, { timeout: 10000 });
ok(true, 'and it lands on the case study');
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
await page.keyboard.press('Escape');
await page.waitForURL(/home\.html/, { timeout: 10000 });
ok(true, 'Esc goes back to the mat');

// Keyboard focus shows on the pins (all: unset once took the ring away).
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
await page.locator('.pin').nth(2).focus();
await page.keyboard.press('Shift+Tab');
await page.keyboard.press('Tab');
const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
ok(ring === 'solid', `a focused pin shows its focus ring (${ring})`);

// One Pause choice for both pages.
await page.getByRole('button', { name: 'Pause motion' }).click();
await page.goto(base + 'case.html');
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
ok((await page.locator('[data-pause]').getAttribute('aria-pressed')) === 'true', 'Pause on the mat still holds on the case study');
await page.locator('[data-pause]').click();

// Phones: the case study's sections fold, and open with a tap.
const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
phone.on('pageerror', (e) => errors.push(e.message));
await phone.goto(base + 'case.html');
await phone.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 });
const first = phone.locator('#s1 p').first();
ok(!(await first.isVisible()), 'on a phone the sections start folded');
await phone.locator('#s1 h2 button').click();
ok(await first.isVisible(), 'and a tap opens one');
await phone.close();

ok(errors.length === 0, `no page errors ${errors.join(' | ')}`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
