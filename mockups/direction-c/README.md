# Direction C: the scan mat

Phase 1 of the UI rework: a design mock-up, not site code. Nothing here is built
or served by Astro (it sits outside `src/`).

**The idea.** The whole site is laid out on the printed marker mat the foot scanner
measures against, at true scale (1 unit = 1 mm). Each part of the site is an object
standing on its own printed station: the real calibration object for the foot
scanner, a stair of slabs for the build log (one per published entry), a gyroid for
mathematics, a length of net for tennis, a knight for chess and a small network for
machine learning. You browse by rolling a tennis ball (real size, 67 mm) to a
station; its card opens with the status, a line and the way in. Opening a project
brings the camera down onto that object, which stays in view beside the text with
its features and measured dimensions labelled.

## Files

- `home.html`, `case.html`: the two pages. Open them through a local server from
  the repo root (they import three.js from `node_modules` and assets from `public/`).
- `world.js`: the three.js scene shared by both.
- `c.css`: styles, on the site's existing colour tokens.
- `shoot.mjs`: `node mockups/direction-c/shoot.mjs` serves the repo and writes
  `screens/*.png` at 1440 and 390 wide.

## Where the ideas came from

- **Bruno Simon's portfolio**: the site *is* a small physical world you move through
  with the keyboard, and sections are places you go to rather than links you read.
  His vehicle and island became a tennis ball on Brandon's own scan mat.
- **Active Theory**: a persistent 3D scene behind a thin interface, and opening a
  project as a camera move into the scene rather than a page change. Here, the
  case study keeps the object on screen beside the text.
- **Brandon's own work**: the mat with its border markers and 100 mm check bar, the
  calibration object (the real STL), the title block from the site's first
  drawing-sheet design, optic yellow for the ball.

## Rules it keeps

- **Every word is from the site** (`src/pages`, `content/`). Card lines are the
  project summary, About sentences and published log entries (draft log entries
  are not counted). The ball's x/y readout is its live position on the mat, not a
  claim. The footer AI line is kept; the case study also carries Brandon's line
  "Built with Claude Code, which wrote most of the code while I directed it" and
  the not-a-medical-device line.
- **Privacy**: no foot anywhere; only the calibration object.
- **Fallbacks**: without JS or WebGL (`?nogl`) the page is the list of six tiles
  with the existing stills, and the Mat/List and Pause controls disappear. Reduced
  motion (and `?still`) draws one still frame. The pins over the objects are real
  buttons, so Tab walks station to station and rolls the ball there.
- **Motion**: the camera drifts about 6° over 40 s and the station ring breathes, so
  nothing looks frozen; one Pause motion switch stops it all. No sound.
- **Contrast**: text never sits on the scene directly. It is on dark panels
  (frost on near-black) or printed in ink on the paper mat. axe finds 0 violations
  on all three states at both widths, but axe can't see through the canvas, so the
  panels are what guarantee it.

## Not checked

- Real GPU rendering, frame rate and load weight: these screenshots use software
  WebGL, which the live site refuses on purpose. The 834 KB STL and three.js would
  need the site's lazy-load-on-interaction treatment.
- Safari and touch: dragging the ball on a phone, and the bottom sheet's
  horizontal chip row.
- The case study's phase strip highlights phases 0 and 1 as the published case
  study says; that table is out of date (NEXT.md: phases 2 and 3 are built).
