# Where we stopped — 2 Dec 2026

Brought up to date on 2 Dec 2026 against `git log` (main at `dd3099f`, 20 Nov).
Picking this back up: read this file first, then `CLAUDE.md`, `CONTRIBUTING.md`
and `DEPLOY.md`. The project handoff (how this repo runs as a Claude Code
Project, and the task backlog) is `PROJECT_HANDOFF.md`.

## State

Site is built, verified, and pushed to github.com/BrandonG0123/brandongreene-site
(main). **Deploys are automatic:** tank pulls `main` every few seconds and
rebuilds, so a push is live on brandongreene.dev almost at once, before CI has
finished. Verify locally before pushing. (Manual steps, if ever needed, are in
`DEPLOY.md`.)
For the latest state run `git log --oneline`.

```bash
cd /Users/bgreene/code/brandongreene-site
npm install          # if node_modules is gone
npm run dev          # http://localhost:4321
npm test             # build + axe + links + budget
npx lhci autorun     # Lighthouse
```

## Done

- **Pages**: home, `/projects`, `/projects/<slug>`, `/about`, `/log`,
  `/resume`, 404. RSS, sitemap, generated robots.txt, canonical URLs,
  Person + CreativeWork structured data.
- **Design**: built to `content/notes/design-brief.md` — drawing-sheet layout
  with a margin rail, Fraunces / Atkinson Hyperlegible Next / IBM Plex Mono
  self-hosted (152 KB, 4 faces), verified-contrast palette, light and dark
  themes following the OS.
- **Status system**: Shipped / In progress / Planned as shape + label + colour.
  Planned gets one line and no page.
- **Placeholders**: six `content/projects/slot-*.md` layout slots, dev-only by
  construction (`src/lib/visibility.ts` gates on `import.meta.env.DEV`).
  CI additionally asserts none reached `dist/`.
- **CI** (`.github/workflows/ci.yml`): axe-core over every page × 2 themes ×
  3 viewports, link resolution, performance budget, Lighthouse ≥ 95.
  All failing builds, nothing advisory.
- **Social cards**: generated per project at `/og/<slug>.png` plus a site
  default, built by `src/lib/og.ts`. `og:image` and `twitter:image` wired, and
  the link checker validates those URLs resolve.
- **Favicon** and theme-color.
- **Self-hosted deploy**: `scripts/deploy.sh` (build → verify → rsync, with a
  placeholder guard), `deploy/Caddyfile` and `deploy/nginx.conf`, and a
  Cloudflare Tunnel setup in `DEPLOY.md`. Build-time `PUBLIC_ALLOW_INDEXING` (fails closed: hidden unless `=true`)
  switch verified in both directions.
- **Responsive images**: hero images use Astro's asset pipeline — AVIF and WebP
  with a JPEG fallback at 1x and 2x, dimensions read from the file so they
  cannot be wrong. Verified end to end with a test image, which was then
  removed. Drop a photo next to the markdown and it works.

## The futuristic redesign (7 Oct 2026)

Brandon asked for a full-futuristic, animated, 3D site. Built on a branch, reviewed,
then merged to main.

- **Look**: near-black ground, electric ice (#4DF3FF) with violet in the 3D, and
  optic yellow (#D4FF3A, the tennis-ball colour) reserved for the ball. Unbounded
  for display; Atkinson Hyperlegible Next stays for body text. The old vellum
  design survives intact as an opt-in "Reading mode".
- **Home, in acts**: gyroid hero → scroll-scrubbed serve → kinetic type band →
  project cards with hologram stills → build-log timeline → closing section.
- **Gyroid hero** (`src/scripts/gyroid.ts`): raymarched in one shader. Shows a
  pre-rendered still at load; the live shader starts on first interaction, and
  refuses software WebGL. `npm run render:still` regenerates the still.
- **Serve** (`ServeChapter.astro`, `scripts/serve.ts`): shows an illustrative,
  hand-keyframed serve labelled "Illustration · not footage" on the stage, with
  no measured numbers, until `public/serve/pose.json` (real pose data from
  Brandon's own footage) exists; then it switches to real mode with joint-angle
  telemetry. Brandon's decision, 7 Oct 2026. Three explicit states: no-JS,
  reduced motion, live.
- **3D model viewer** (`ModelViewer.astro`, `scripts/viewer.ts`): three.js, lazy
  loaded, follows the mouse, keyboard-operable. Card stills via
  `npm run render:models`.
- **Motion** (motion.dev) drives scroll-linked and spring animation.
- **About intro, "Ignition" (7 Oct)**: `src/components/AboutIntro.astro` and
  `src/scripts/intro/`. A real-looking tennis ball catches fire; its embers cool
  into scan points that become a chess knight, the scanner's calibration object
  (printed in layers, then scanned), a neural network and the gyroid (its
  equation typed out), then explode into five pieces that are links. About 10 s,
  once per visit, skippable, Replay afterwards. Synthesised sound effects
  (ignition, fire, transitions, explosion, landing chimes; no words) play
  quietly by themselves when the browser allows it. Mute is always on screen
  and remembered. Reduced motion, no capable GPU,
  or no JS: the same five links as tiles with stills (`npm run render:about`).
- **Phones (7 Oct)**: top-level pages are pictures and short labels; the
  paragraphs live one tap down (folding sections on About and the Build log,
  `src/scripts/phone-collapse.ts`), and the articles use a smaller phone type
  scale. Checked in mobile Safari on the iPhone simulator.
- **The About film** is its own project: `~/code/about-film` (brief in
  `PROMPT.md`), meant to run as a cloud session on Fable. It produces a
  `handoff/` package; putting it on the About page is a separate step here.
- **Details, self-review round (7 Oct)**: chapter rail on wide screens (Origin /
  Work / Build log / Elsewhere, scroll-spy); case studies get "On this page", a
  reading time and a pinned 3D viewer beside the text; a tape measure runs
  through the word band; the 404 is a line call ("Out."); the favicon is an
  optic-yellow ball, with an iPhone icon from `npm run render:icons`; links in
  text get a hairline underline that drops on hover.

## Since the redesign (8 Oct – 20 Nov 2026)

- **"See the work" guided scroll** (`src/scripts/tour.ts`): walks through the
  serve at reading pace on a continuous path; any input stops it and a key skips
  it. Fixed for iPhone and Safari on 14 Oct (`22d7056`).
- **Ambient drift** (`src/components/Drift.astro`, 14 Oct, `e39e727`): faint
  scan points crossing slowly in front of the page and light streaks behind it,
  only on the browsing pages (Home, Projects, Build log, About). Articles and
  the résumé stay still. The header's Pause motion switch pauses it too.
- **Content** (15–16 Oct, `64a479d`, `248eb5a`): tennis and chess on `/about`
  and `/resume`, so `/about` has no fill-in markers left; résumé skills; Contact
  removed until a working alias exists; four build-log drafts (still
  `draft: true`), each ending with the AI line.
- **Root `CLAUDE.md` and `PROJECT_HANDOFF.md`** (27–30 Oct, `5bf82fc`..`562310d`):
  the repo's rules for Claude Code threads, and the Project handoff. The build
  doesn't read either.
- **Forge pages** (4 and 20 Nov, `d8bdef5`, `dd3099f`): `/forge/privacy` and
  `/forge/support` for the Forge iPhone and iPad app.

## Verified, last run

Last run 7 Oct 2026 (`5143b50`), locally on the Mac. CI on `main` has passed
since, through `dd3099f` (20 Nov: build, accessibility, links, budget and
Lighthouse).

| Check | Result |
|---|---|
| axe-core | 42 page checks (7 pages × 2 themes × 3 viewports), **0 violations** |
| Lighthouse (launch mode) | performance 99–100, a11y / best practices / SEO 100, all six pages × 3 runs |
| TBT | 7 ms worst case |
| LCP | 539 ms worst case (budget 2000) |
| CLS | 0.019 home, 0.001 or less elsewhere (budget 0.1) |
| JS | critical 84 KB on home (budget 100); 3D viewer is a 157 KB-gzip lazy chunk (budget 200) |
| CSS | budgeted per page now (render-blocking, 60 KB): heaviest is home at 48.9 KB. It used to be one site-wide total, which charged every page for the About intro's styles |
| Links | 32 internal, all resolve (incl. social cards) |
| Reduced motion / no JS | nothing moves on its own; everything readable without JS |

## Next, in order

1. **Content interview, rounds 2 and 3.** This is the actual bottleneck —
   everything else is machinery waiting on it.
   - The foot scanner case study: its phase table predates Phases 2–3, the
     iPhone app and the first-fit insole, and it doesn't carry the AI line yet.
     Open questions are listed in `content/projects/foot-scanner.md`.
   - The other projects Brandon has started but hasn't described.
   - Résumé facts: coursework and maths competitions.
2. **The résumé's `TODO Brandon` comment** (`src/pages/resume.astro`) is the
   last fill-in left; `/about` has none since 15 Oct.
3. **Launch.** Deploying is done: brandongreene.dev is live from tank (it pulls
   `main` and rebuilds automatically) and hidden from search on purpose. Launch
   means building with `PUBLIC_ALLOW_INDEXING=true` on tank, and only after: the
   fill-in markers are gone, Brandon has approved the footer's AI-disclosure
   wording, and his parents have reviewed the site. Known and accepted: the
   machine goes down roughly weekly; until that's fixed, the URL shouldn't go
   anywhere that gets one shot.
4. **Manual accessibility pass** — `docs/manual-a11y-test.md`. Automated tooling
   catches about a third of real issues; this is the part that matters.
5. Delete unused `slot-*.md` files once real projects replace them.
6. Add real images to the foot scanner page once there is something to
   photograph. The pipeline is built and verified — see CONTRIBUTING.md.

## Open questions for Brandon

- **Four build-log drafts are waiting for him** (`content/log/2026-10-0*` and
  `2026-10-1*`, all `draft: true`, so not public). Written from the footscan git
  history, each ending "Built with Claude Code, which wrote most of the code
  while I directed it" (his answer, 16 Oct). He wants to read them before they
  go public; publishing = deleting the comment and `draft: true`.
- **AI disclosure on the foot scanner:** Claude Code wrote most of its code,
  with Brandon directing (16 Oct). The case study must say so when it's
  rewritten.
- **Contact is off for now** (15 Oct: no preference given, and an address that
  bounces is worse than none). To add it: set up Cloudflare Email Routing for
  hello@brandongreene.dev, then add a Contact section to /about and a "Get in
  touch" link to the footer. Never his personal address.
- Résumé still needs: coursework worth naming and maths competitions (skills
  done 16 Oct, with the AI-agent qualifier).
- **The AI disclosure line in the footer** — drafted, not approved. It reads:
  "Designed and coded with substantial help from Claude, an AI model. The
  projects are mine, and every claim on this site is checked against them."
  His rule requires disclosure; the exact words are his call.
- **Serve footage** — film it (tripod, side-on, slo-mo, nobody else in frame, no
  recognisable court), then run pose estimation to produce `pose.json`. The
  illustration is live until then.
- **footscan portfolio export** — the prompt is at `~/code/footscan-portfolio-prompt.md`;
  the case study's phase table is now out of date (Phases 2–3 are built).
- **About intro voiceover (optional)** — the slot is built and invisible until
  two files exist:
  - `public/about/voiceover.m4a` (straight from Voice Memos) or `.mp3`
  - `public/about/voiceover.vtt`: captions, which also become the on-page
    transcript

  The picture runs about 10 s: tennis 0–1.0, fire 1.0–2.4, chess 2.6, the
  scanner 4.2, machine learning 5.8, maths 7.2, everything 8.9–10.2. The voice
  can run longer over the settled pieces, and it plays together with the
  effects. These are real seconds: the score in `src/scripts/intro/index.ts`
  (`TIMING`, `CAPTIONS`, `END`) runs at `PACE` 1.25. The effects play quietly
  by themselves when the browser allows it, unless the reader muted them
  before; the voiceover plays only when someone presses "Play with sound", and
  then the voice is the clock the picture follows. Keep it free of school,
  location or schedule details; parents review it before launch. After adding the files, rebuild.
- **About intro links** — Mathematics currently goes to /projects ("Under every
  project"). Change the target or wording in `AboutIntro.astro` if he'd rather.

- When the teacher wants the site done (Brandon said "no hard deadline" but
  also that the site is a deliverable of the study — those conflict).

## Decided

- **15 Oct:** tennis since he was little (school team, tournaments, lessons,
  for fun); chess in rated over-the-board tournaments and online, no rating
  shown (`64a479d`).
- **15 Oct:** the study started 11 Sept 2026, confirmed (`64a479d`).
- **15 Oct:** the CS teacher stays unnamed (PROJECT_HANDOFF.md, D).
- **15 Oct:** only the shoe and calibration-object scans may appear on the
  site, never his foot.
- **15 Oct:** Contact stays off until an alias on the domain (hello@) works;
  his personal address never appears (`64a479d`).
- **16 Oct:** Claude Code wrote most of the foot scanner's code while Brandon
  directed it; the build-log drafts end with that line, and the case study
  must too (`248eb5a`).
- **7 Oct:** the serve stays a labelled illustration until `pose.json` exists
  from his own footage (`af6ca13`).

## Standing constraints

- Never publish a number Brandon didn't give. No estimates written as results.
- Group work labelled as group work, with his specific contribution named.
- No home address, phone number, school schedule or daily routine.
- Brandon is a minor publishing under his real name — parents should see the
  site before it becomes indexable.
- Insoles are medical-adjacent: the site may describe a scanning and
  fabrication pipeline, but must not claim medical efficacy or fit accuracy
  that hasn't been measured.
