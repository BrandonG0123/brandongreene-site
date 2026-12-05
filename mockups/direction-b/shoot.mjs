// Screenshots the Direction B mock-ups: desktop 1440 and phone 390, the first
// screen and the whole page, each page with reduced motion and no JS, the
// phone menu open, and a tap on the court in flight and landed.
// Run from the repo root: node mockups/direction-b/shoot.mjs
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'screens');
mkdirSync(out, { recursive: true });
const pages = { home: 'index.html', case: 'case-study.html' };
const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

const browser = await chromium.launch();
for (const [size, viewport] of Object.entries(sizes)) {
  for (const [name, file] of Object.entries(pages)) {
    for (const mode of ['default', 'reduced', 'nojs']) {
      const ctx = await browser.newContext({
        viewport, deviceScaleFactor: 2, javaScriptEnabled: mode !== 'nojs',
        reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
      });
      const page = await ctx.newPage();
      await page.goto(pathToFileURL(join(here, file)).href);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(mode === 'default' ? 2500 : 300);
      const base = `${name}-${size}${mode === 'default' ? '' : '-' + mode}`;
      if (mode === 'default') await page.screenshot({ path: join(out, `${base}-first-screen.png`) });
      // Scroll through once so each section's ball has dropped onto its mark.
      if (mode !== 'nojs') {
        const h = await page.evaluate(() => document.body.scrollHeight);
        for (let y = 0; y < h; y += viewport.height / 2) { await page.mouse.wheel(0, viewport.height / 2); await page.waitForTimeout(150); }
        await page.waitForTimeout(1300);
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(300);
      }
      await page.screenshot({ path: join(out, `${base}-full.png`), fullPage: true });
      await ctx.close();
    }
  }
}
// The two interactions: the phone menu open, and a tap on the court.
{
  const ctx = await browser.newContext({ viewport: sizes.phone, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  await page.waitForTimeout(800);
  await page.click('[data-menu]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, 'home-phone-menu-open.png') });
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: sizes.desktop, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  await page.waitForTimeout(800);
  await page.mouse.click(1000, 360);
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(out, 'home-desktop-tap-midflight.png') });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, 'home-desktop-tap-landed.png') });
  await ctx.close();
}
await browser.close();
