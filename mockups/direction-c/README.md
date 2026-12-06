# Direction C: the scan mat

Phase 1 of the UI rework: a design mock-up, not site code. Nothing here is built
or served by Astro (it sits outside `src/`).

**The idea.** The whole site is laid out on the printed marker mat the foot scanner
measures against, at true scale (1 unit = 1 mm). Each part of the site is an object
standing on its own printed station: the real calibration object for the foot
scanner, a stair of slabs for the build log (one per published entry), a gyroid for
mathematics, a length of net for tennis, a knight for chess and a small network for
machine learning. You browse by rolling a tennis ball (real size, 67 mm): push it
with the arrow keys, drag and flick it with a mouse or a finger, or click a spot
and it rolls there. It slows down on the paper and bounces off the objects and the
mat's edge. When it comes to rest at a station, that station's card opens with the
status, a line and the way in. Opening the foot scanner is one camera move: the
other objects sink into the mat, the ball rolls aside out of frame, the camera comes
down onto the calibration object, and the case study's panel slides in. The move
ends on exactly the case study's opening picture, so the page change doesn't show.

## Files

- `home.html`, `case.html`: the two pages. Open them through a local server from
  the repo root (they import three.js from `node_modules` and assets from `public/`).
- `world.js`: the three.js scene shared by both, with the ball's physics and the dive.
- `sound.js`: the ball's synthesised roll and bounce.
- `c.css`: styles, on the site's existing colour tokens.
- `shoot.mjs`: `node mockups/direction-c/shoot.mjs` serves the repo and writes
  `screens/*.png` at 1440 and 390 wide (`?still` freezes a frame, `&dive=0.7`
  shows the dive at that point, `&help` opens the controls panel, `?nogl` is the
  no-3D page). Pass names to re-shoot only some: `... shoot.mjs case-desktop`.
- `check.mjs`: drives the controls in a browser (keys, a flick, Back to start, Tab,
  Pause, the dive and Esc) and reports pass or fail.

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

## After comparing with the references (5 Dec)

Both references are made for play and wandering; Bruno's adds help and reset tools
to make up for it. Brandon agreed to keep fixed stations (so a reader finds the work
in seconds) and add, on top: free rolling and flicking; the dive shown as frames;
a Controls panel and Back to start; and a quiet roll-and-bounce sound, off by default.

## Rules it keeps

- **Every word is from the site** (`src/pages`, `content/`). Card lines are the
  project summary, About sentences and published log entries (draft log entries
  are not counted). The ball's x/y readout is its live position on the mat, not a
  claim. The footer AI line is kept; the case study also carries "Built with
  Claude Code, which wrote most of the code while I directed it", which NEXT.md
  records as Brandon's own answer (16 Oct) for the foot scanner's AI disclosure,
  and the not-a-medical-device line. The case study's sections are whole sentences
  from `content/projects/foot-scanner.md`, word for word, some cut short; "What I
  got wrong" is left out because the source marks it to be confirmed by Brandon.
  The phase strip shows the phase names only: the published status table is out
  of date, so it claims none.
- **Privacy**: no foot anywhere; only the calibration object.
- **Fallbacks**: without JS or WebGL (`?nogl`) the page is the list of six tiles
  with the existing stills, and the Mat/List and Pause controls disappear. Reduced
  motion (and `?still`) draws one still frame. The pins over the objects are real
  buttons, so Tab walks station to station and rolls the ball there.
- **Motion**: the camera drifts about 6° over 40 s and the station ring breathes, so
  nothing looks frozen; one Pause motion switch stops it all, remembered across
  pages and visits under the site's own `motion` key. Paused or with reduced
  motion, nothing rolls: the ball goes straight to where it's sent (arrow keys step
  it 40 mm), dragging still places it, and opening a project skips the dive.
- **Sound**: off until the reader turns it on (remembered). Then a soft roll that
  follows the ball's speed and a dull knock on bounces, both quiet; no audio context
  exists until that first click.
- **Phones**: a swipe on the mat scrolls the page to the list as usual; only the
  ball itself takes the drag (its handle has its own `touch-action`).
- **Contrast**: text never sits on the scene directly. It is on dark panels
  (frost on near-black) or printed in ink on the paper mat. axe finds 0 violations
  on all three states at both widths, but axe can't see through the canvas, so the
  panels are what guarantee it.

## Checked

`check.mjs`: 14 of 14 pass in software-rendered Chromium, after the fixes from `/code-review` (medium). axe: 0 violations on the mat, the controls panel, mid-dive, the no-3D page and the case study, at both widths. It found the header's
buttons and the station pins couldn't be clicked (`all: unset` made them inherit
`pointer-events: none` from their overlay); fixed.

Reviewed with `/code-review` (high, the whole branch) and again at medium on
Brandon's Mac; every finding is fixed. The codex review couldn't run: Codex was
over its usage limit (5 Dec).

## Not checked

- Real GPU rendering, frame rate and load weight: these screenshots use software
  WebGL, which the live site refuses on purpose. The 834 KB STL and three.js would
  need the site's lazy-load-on-interaction treatment.
- Safari and touch: flicking the ball with a finger, the swipe-to-scroll split,
  and the bottom sheet's horizontal chip row. Only a real iPhone (or the iOS
  Simulator) shows these.
- How the roll and bounce feel at a real 60 fps, and how the sound sounds: the
  cloud machine has no GPU and no speakers.
- The dive is a single camera move here; the case study doesn't yet play its labels
  in on arrival, or reverse the dive on the way back.
