#!/usr/bin/env node
/**
 * Check the foot scanner's real model with software WebGL.
 * Run separately from CI: npm run build && npm run test:viewer
 */
import { chromium } from 'playwright';
import sharp from 'sharp';
import { serveDist } from './lib/serve.mjs';

const { server, port } = await serveDist('dist', 4394);
const url = `http://localhost:${port}/projects/foot-scanner/`;
let browser;
let failed = false;
const report = (ok, name, detail) => {
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

async function open({ paused = false, light = false, phone = false } = {}) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: 'no-preference',
  });
  await page.addInitScript(({ paused, light }) => {
    if (paused) localStorage.setItem('motion', 'paused');
    if (light) localStorage.setItem('theme', 'light');
  }, { paused, light });
  await page.goto(url);
  // Keep the sticky header in the tab order so we can still switch themes.
  await page.addStyleTag({ content: '.site-header { opacity: 0 !important; }' });
  const stage = page.locator('.viewer__stage');
  await stage.scrollIntoViewIfNeeded();
  await page.waitForSelector('.viewer--ready, .viewer--failed', { timeout: 60_000 });
  if (await page.locator('.viewer--failed').count()) throw new Error('Model failed to load');
  // The canvas fades in. That alone mustn't pass the motion check.
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.viewer__canvas')).opacity === '1');
  return { page, stage, pause: page.locator('[data-viewer-pause]') };
}

// Moving the mouse anywhere on the page would tilt the model.
async function press(button) {
  await button.focus();
  await button.page().keyboard.press('Enter');
}

async function moves(stage) {
  const first = await stage.screenshot();
  const start = performance.now();
  while (performance.now() - start < 15_000) {
    const frame = await stage.screenshot();
    if (performance.now() - start >= 200 && !frame.equals(first)) return true;
  }
  return false;
}

async function settles(stage) {
  let last = await stage.screenshot();
  let since = performance.now(), matches = 0;
  const deadline = since + 30_000;
  while (performance.now() < deadline) {
    const frame = await stage.screenshot();
    if (!frame.equals(last)) {
      last = frame;
      since = performance.now();
      matches = 0;
    } else if (++matches >= 8 && performance.now() - since >= 2000) {
      // The line spends part of each sweep above the object. Require a
      // longer still interval and several captures even on a slow renderer.
      return true;
    }
  }
  return false;
}

async function samePicture(a, b) {
  const pixels = (png) => sharp(png).raw().toBuffer({ resolveWithObject: true });
  const [first, second] = await Promise.all([pixels(a), pixels(b)]);
  if (first.info.width !== second.info.width || first.info.height !== second.info.height) return false;
  // Separate WebGL contexts can round antialiased edges differently. Allow
  // one level out of 255 per channel, so a change of ink or grid still fails.
  return first.data.length === second.data.length &&
    first.data.every((value, i) => Math.abs(value - second.data[i]) <= 1);
}

async function switchAndMatch(page, stage, expected) {
  await press(page.locator('[data-theme-toggle]'));
  // The theme changes before a sleeping viewer has drawn its new colours.
  const deadline = performance.now() + 10_000;
  while (performance.now() < deadline) {
    if (await samePicture(expected, await stage.screenshot())) return true;
  }
  return false;
}

try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  {
    const { page, stage, pause } = await open();
    const label = await pause.textContent();
    const pressed = await pause.getAttribute('aria-pressed');
    report(await moves(stage) && label === 'Pause motion' && pressed === null, 'running model moves', label);
    await press(pause);
    const local = await page.evaluate(() => localStorage.getItem('motion') === null);
    report(await settles(stage) && await pause.textContent() === 'Play motion' && local,
      'Pause motion settles and stays still without changing the site setting');
    await press(pause);
    report(await moves(stage) && await pause.textContent() === 'Pause motion', 'Play motion starts it again');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    report(await settles(stage) && await pause.isHidden(), 'enabling reduced motion stops the running model');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    report(await moves(stage) && await pause.isVisible(), 'leaving reduced motion restores playback');
    await page.close();
  }

  {
    const { page, stage, pause } = await open({ paused: true });
    const label = await pause.textContent();
    report(await settles(stage) && label === 'Play motion', 'remembered pause stays still', label);

    const dark = await stage.screenshot();
    const direct = await open({ paused: true, light: true });
    const light = await direct.stage.screenshot();
    await direct.page.close();
    const reading = await switchAndMatch(page, stage, light);
    report(!dark.equals(light) && reading, 'Reading mode matches on load and after switching');
    report(await switchAndMatch(page, stage, dark), 'switching back restores the dark model');
    await page.close();
  }

  {
    const { page, stage } = await open({ phone: true });
    const action = await stage.locator('canvas').evaluate((canvas) => getComputedStyle(canvas).touchAction);
    report(action === 'pan-y', 'phone allows vertical scrolling', action);
    await page.close();
  }
} catch (error) {
  report(false, 'viewer check', error.message);
} finally {
  await browser?.close();
  server.close();
}
process.exit(failed ? 1 : 0);
