// Screenshots the Direction B mock-ups: desktop 1440 and phone 390, the first
// screen and the whole page, plus each page with reduced motion and no JS.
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
      await page.screenshot({ path: join(out, `${base}-full.png`), fullPage: true });
      await ctx.close();
    }
  }
}
await browser.close();
