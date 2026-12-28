#!/usr/bin/env node
/**
 * "Every link resolves or is not shown."
 *
 * Internal links are checked against the built output. External links are
 * checked over the network unless --skip-external is passed.
 */
import { existsSync } from 'node:fs';
import { formatProblem, inspectBuiltPages, loadBuiltPages } from './lib/built-pages.mjs';
import { SITE } from '../astro.config.mjs';

const skipExternal = process.argv.includes('--skip-external');
if (!existsSync('dist')) {
  console.error('Missing dist/ — run npm run build first.');
  process.exit(1);
}

const { problems, external, pages, links, jumps } = inspectBuiltPages(loadBuiltPages('dist'), { site: SITE });
for (const problem of problems) console.error(formatProblem(problem));

let broken = problems.length;
const report = (href, from, status) => {
  broken++;
  console.error(`BROKEN ${status}  ${href}`);
  console.error(`  linked from: ${[...from].join(', ')}`);
};

if (skipExternal) {
  console.log(`Skipped ${external.size} external link(s).`);
} else {
  for (const [href, from] of external) {
    const res = await fetch(href, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    // Some hosts reject HEAD; retry with GET before calling it broken.
    if (!res || !res.ok) {
      const retry = await fetch(href, { redirect: 'follow' }).catch(() => null);
      if (!retry || !retry.ok) report(href, from, retry ? retry.status : 'unreachable');
    }
  }
}

const checkedExternal = skipExternal ? 0 : external.size;
console.log(`\nChecked ${links} internal links (${jumps} jump links) and ${checkedExternal} external links across ${pages} pages.`);
if (broken) {
  console.error(`${broken} problem(s). Build fails.`);
  process.exit(1);
}
console.log('All links resolve.');
