import { deepStrictEqual } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep the names of assets without reading models, fonts and photos into memory.
export function loadBuiltPages(dir) {
  const files = new Map();
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const file = relative(dir, path).replaceAll('\\', '/');
    const text = /\.(html|css|xml)$/i.test(file) || file === 'robots.txt';
    files.set(file, text ? readFileSync(path, 'utf8') : null);
  }
  return files;
}

function decode(text) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  return text.replace(/&(amp|quot|apos|lt|gt|#\d+|#[xX][\da-fA-F]+);/g, (_, entity) => {
    if (entity[0] !== '#') return named[entity];
    const code = Number(entity.slice(1).replace(/^x/i, '0x'));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
  });
}

function attributes(tag) {
  const attrs = Object.create(null);
  const attribute = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const [, name, double, single, bare] of tag.matchAll(attribute)) {
    attrs[name.toLowerCase()] = decode(double ?? single ?? bare);
  }
  return attrs;
}

function srcsetLinks(value, add) {
  // Commas inside a URL (especially data: images) belong to the URL.
  const urls = /[^\s,]\S*/g;
  let match;
  while ((match = urls.exec(value))) {
    const [url] = match;
    add(url.replace(/,+$/, ''));
    if (url.endsWith(',')) continue;
    const comma = value.indexOf(',', urls.lastIndex);
    if (comma === -1) break;
    urls.lastIndex = comma + 1; // Skip the width or pixel density.
  }
}

function cssLinks(css, add) {
  // Consume the whole quoted URL. The grain SVG itself contains url(%23n).
  const token = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\burl\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^)]*))\s*\)/gi;
  for (const [, double, single, bare] of css.matchAll(token)) {
    const url = double ?? single ?? bare;
    if (url) add(url.trim());
  }
}

function readHtml(html, add, problem, hidden) {
  const ids = new Set();
  const markup = [];
  let noindex = false;
  let text = '';
  let banner;
  let end = 0;

  // Read whole tags so an attribute value can't masquerade as a second tag.
  const tags = /<!--[\s\S]*?-->|<(\/?)([a-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  let match;
  while ((match = tags.exec(html))) {
    text += html.slice(end, match.index);
    end = tags.lastIndex;
    const [tag, closing, name, raw] = match;
    markup.push(tag);
    if (tag.startsWith('<!--')) {
      if (/^<!--\s*DRAFT\b/.test(tag)) problem('<!-- DRAFT', 'a draft comment reached the page');
      continue;
    }

    const element = name.toLowerCase();
    if (banner && element === banner.element) {
      banner.depth += closing ? -1 : 1;
      if (!banner.depth) {
        if (/Unpublished\s+draft/.test(decode(text.slice(banner.start)))) {
          problem('Unpublished draft', 'the draft banner is still on the page');
        }
        banner = null;
      }
    }
    if (closing) continue;
    const attrs = attributes(raw);
    if (attrs.id) ids.add(attrs.id);
    for (const key of ['href', 'src', 'poster', 'data-src']) {
      if (attrs[key]) add(attrs[key]);
    }
    if (attrs.srcset) srcsetLinks(attrs.srcset, add);
    if (element === 'meta') {
      const key = (attrs.property ?? attrs.name ?? '').toLowerCase();
      if (attrs.content && (key === 'og:image' || key === 'twitter:image')) add(attrs.content);
      if (attrs.name?.toLowerCase() === 'robots' && /(?:^|[\s,])noindex(?:$|[\s,])/i.test(attrs.content)) {
        noindex = true;
      }
    }
    const classes = attrs.class?.split(/\s+/) ?? [];
    if (classes.includes('placeholder-flag')) problem('placeholder-flag', 'a layout placeholder is still marked');
    if (!banner && (classes.includes('draft-banner') || element === 'draft-banner')) {
      banner = { element, start: text.length, depth: 1 };
    }

    // Keep the opening tag (in particular script src), never scan its body as HTML.
    if (element === 'script' || element === 'style') {
      const close = new RegExp('</' + element + '\\s*>', 'ig');
      close.lastIndex = end;
      const stop = close.exec(html);
      if (element === 'style') cssLinks(html.slice(end, stop?.index), add);
      end = tags.lastIndex = stop ? close.lastIndex : html.length;
    }
  }
  // A fill-in can also leak through alt text or a meta description.
  const prose = decode(text + html.slice(end) + ' ' + markup.join(' ')).replace(/\s+/g, ' ');
  for (const marker of ['Layout slot, not a project', '[To fill in']) {
    if (prose.includes(marker)) problem(marker, 'unfinished text reached the page');
  }
  if (hidden && !noindex) problem('noindex', 'robots.txt blocks the site but the robots meta tag lacks noindex');
  return ids;
}

function findFile(files, pathname) {
  const path = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
  // Only the names in the build know the right case on a Mac or Windows.
  const candidates = path ? [path, path + '/index.html', path + '.html'] : ['index.html'];
  return candidates.find((file) => files.has(file));
}

// Collect ids first. A jump can point to a page we haven't read yet.
export function inspectBuiltPages(files, { site }) {
  const origin = new URL(site).origin;
  const hidden = /^[ \t]*Disallow:[ \t]*\/[ \t]*(?:#.*)?$/im.test(files.get('robots.txt') ?? '');
  const ids = new Map();
  const references = [];
  const problems = [];
  const external = new Map();
  let links = 0;
  let jumps = 0;

  for (const [page, text] of files) {
    if (text == null) continue;
    const base = new URL(origin);
    base.pathname = '/' + page.replaceAll('%', '%25');
    const add = (target, field) => references.push({ page, base, target, field });
    const problem = (target, reason) => problems.push({ page, target, reason });
    if (/\.html$/i.test(page)) {
      ids.set(page, readHtml(text, add, problem, hidden));
    } else if (/\.css$/i.test(page)) {
      cssLinks(text, add);
    } else if (page === 'rss.xml' || /(^|\/)sitemap[^/]*\.xml$/.test(page)) {
      const fields = page === 'rss.xml'
        ? /<(link|guid)\b[^>]*>([^<]*)<\/\1>/gi
        : /<(loc)\b[^>]*>([^<]*)<\/\1>/gi;
      for (const [, field, url] of text.replace(/<!--[\s\S]*?-->/g, '').matchAll(fields)) {
        add(decode(url.trim()), field);
      }
    }
  }

  for (const { page, base, target, field } of references) {
    const problem = (reason) => problems.push({ page, target, reason: field ? field + ' — ' + reason : reason });
    try {
      const url = new URL(target, base);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      if (url.origin !== origin) {
        if (!external.has(url.href)) external.set(url.href, new Set());
        external.get(url.href).add(page);
        continue;
      }

      links++;
      const file = findFile(files, url.pathname);
      if (!file) {
        problem('no matching file or page in the build');
      } else if (ids.has(file) && url.hash) {
        jumps++;
        const id = decodeURIComponent(url.hash.slice(1));
        if (id !== 'top' && !ids.get(file).has(id)) problem('no id "' + id + '" in ' + file);
      }
    } catch (error) {
      if (!(error instanceof URIError) && error.code !== 'ERR_INVALID_URL') throw error;
      problem('invalid URL or percent encoding');
    }
  }
  return { problems, external, pages: ids.size, links, jumps };
}

export function checkBuiltPages(files, options) {
  return inspectBuiltPages(files, options).problems;
}

// This runs on every build, even when every real link is good.
function checkSample() {
  const site = 'https://example.org';
  const files = new Map([
    ['robots.txt', 'User-agent: *\nDisallow: /\n'],
    ['index.html', `
      <meta content="nofollow, noindex" name="robots">
      <a href="/log">Log</a><a href='${site}/log/?q=a&amp;b#caf%C3%A9'>Entry</a>
      <a href="#top">Top</a><a id="a&amp;b" href="#a&#38;b">This draft</a>
      <a href="/flat/#">Flat</a><a href="https://example.org.invalid/">Elsewhere</a>
      <!-- <a href="/ignored"> --><script src="/app.js">"<a id='ghost' href='/ignored'>"</script>
      <style>.grain{background:url("data:image/svg+xml,<svg filter='url(%23n)'/>")}
        .hero{background:url('/still.jpg')}</style>
      <a href="/gone">Missing</a><a href="/Log">Case</a>
      <a data-id="ghost" href="#ghost">Missing jump</a><a href="/log#old">Old</a>
      <img srcset="data:image/png;base64,AA 1x, /ok.png 2x, /large.png 3x">
      <video poster="/poster.png"></video><div data-src="/model.stl"></div>
      <meta property="og:image" content="/card.png"><meta content="/tweet.png" name="twitter:image">
      Layout slot, not a project <span class="tag placeholder-flag"></span>
      <div class="draft-banner"><strong>Unpublished draft</strong></div>
      [To fill in] <!-- DRAFT: not ready -->`],
    ['log/index.html', '<p id="caf&#xe9;">A draft</p><img src="../ok.png" alt="[To fill in]">'],
    ['flat.html', '<meta name="robots" content="noindex"><p>Unpublished draft</p><script>"[To fill in"</script>'],
    ['ok.png', null],
    ['assets/main.css', 'src:url(../font.woff2)'],
    ['rss.xml', `<link>${site}/log#entry/</link><guid isPermaLink="true">/log#bad</guid>`],
    ['sitemap-0.xml', '<loc>/log#gone</loc>'],
  ]);
  const home = [
    '/app.js', '/still.jpg', '/gone', '/Log', '#ghost', '/log#old', '/large.png',
    '/poster.png', '/model.stl', '/card.png', '/tweet.png',
    'Layout slot, not a project', 'placeholder-flag', 'Unpublished draft', '[To fill in', '<!-- DRAFT',
  ];
  const expected = [
    ...home.map((target) => ['index.html', target]),
    ['log/index.html', 'noindex'], ['log/index.html', '[To fill in'],
    ['assets/main.css', '../font.woff2'],
    ['rss.xml', site + '/log#entry/'], ['rss.xml', '/log#bad'], ['sitemap-0.xml', '/log#gone'],
  ];
  const problems = checkBuiltPages(files, { site });
  deepStrictEqual(problems.map(({ page, target }) => [page, target]).sort(), expected.sort());

  // A rule for just one directory mustn't put the whole site in hidden mode.
  const publicSite = new Map([['robots.txt', 'Disallow: /private/'], ['index.html', '<a href="/">Home</a>']]);
  deepStrictEqual(checkBuiltPages(publicSite, { site }), []);
}

export function formatProblem({ page, target, reason }) {
  return `${page} → ${target} — ${reason}`;
}

export function checkBuiltSite() {
  let site;
  return {
    name: 'check-built-site',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site;
      },
      'astro:build:done': ({ dir, logger }) => {
        checkSample();
        const files = loadBuiltPages(fileURLToPath(dir));
        const { problems, pages, links, jumps } = inspectBuiltPages(files, { site });
        for (const problem of problems) logger.error(formatProblem(problem));
        if (problems.length) throw new Error(`Found ${problems.length} problem(s) in the built site.`);
        logger.info(`Checked ${pages} pages, ${links} internal links including ${jumps} jump links.`);
      },
    },
  };
}
