---
title: Forge, an iPhone and iPad app for training, food and sleep
summary: An iPhone and iPad app that puts training, food, sleep and recovery logging in one place, built first for my own use.
status: in-progress
areas: [software]
started: 2026-10-24
updated: 2026-12-18
featured: false
collaboration: solo
aiAssisted: "Built with AI coding tools: Claude does coding work and sorts my bug notes each week, and Codex reviews big changes as a second opinion. This is separate from Forge's optional AI features."
links: []
---

## The problem

I wanted one app for training, food, sleep and recovery. Forge is that app, for iPhone and iPad, and I built it first for my own use.

It borrows ideas, not content. The food side takes its cues from Cronometer: verified data first, micronutrients and fast logging. The training side takes its cues from Liftoff: a big exercise library, strength ranks and a bold dark look. Neither app's branding or content is used.

Moving to a new app shouldn't lose old data. Forge imports Cronometer's CSV export, and it reads and writes backups from a separate Workout Log web app.

A test keeps the two apps in step. From the same backup, Forge has to work out the same records, bests and streak as the web app. Liftoff history can't be imported yet, because no export format was found.

I'm not switching all at once. For now I keep Cronometer alongside Forge. The next step is trying Forge's backups, recipes and branded foods on the phone before switching fully.

## What I built

I decide what Forge should do and pick between designs. I use it on my iPhone, and when something is broken or could be better I shake the phone in Forge and write a note with the screen and a screenshot.

Claude, an AI model, does coding work on Forge, and its work is reviewed. Each week Claude sorts my notes, fixes the small bugs and moves the rest to a list of ideas. Each branch gets a review before it merges, and a review log records what was found and fixed.

The review log also says who reviewed. Codex is the usual reviewer. When it couldn't run, the log names what ran instead: separate review agents that never wrote the change, or a self-review.

**Training.** Splits can repeat weekly, rotate, or be flexible: a set number of workouts a week on any days. There is a live workout clock, a rest timer, records, strength ranks, and a written form guide for every built-in exercise, with an animated figure for the main lifts and a video demo. Smart progression suggests when to add weight (more on that below).

**Food.** The diary has an offline USDA food database, barcode lookups, sizes and counts, recipes and saved meals. Meal photos are read by Apple's free on-device recognizer, or by Claude when AI is turned on.

**Quick log.** "Type or say it" turns one typed sentence into sets, a cardio run and diary foods. It shows them for a check, then logs them in one tap.

Quick log reads the sentence on the phone. Rules go first, and where Apple Intelligence is on, Apple's on-device model rereads what the rules missed. It lives in the + menu, and a Control Center control, which the Action Button can use, opens it.

**Sleep, body and readiness.** Forge shows sleep with stages, a weight trend, tape measurements, progress photos and a readiness score. The readiness formula is shown in the app. Strength ranks, targets and readiness come from general formulas and published strength standards. They are guides, not medical advice.

**Home, coach and widgets.** Home has customizable widgets, XP and a streak, and Sparky the mascot. The coach sends Sparky's reminders as notifications, free and on-device. There are Home Screen and Lock Screen widgets and Control Center buttons.

**Looks and iPad.** Forge has several styles. One of them, Clear Glass, has a moving flaming sword behind the glass, drawn by a Metal shader. On iPad it uses a sidebar, and pages flow into two columns when they are wide.

**Tutorial.** An interactive tour runs on the real screens. It opens the right tab, highlights each part and has "try it" steps.

## How it works

**Native, with the log stored on the device.** Forge is SwiftUI with no third-party packages. The log is stored with SwiftData on the device, and progress photos stay inside the app, not in the photo library. Weights are kept in kg, distances in km and lengths in cm, and converted only for display.

**Some features send data off the phone.** Food searches send the search words or barcode to USDA and Open Food Facts. Daily backups, photos and routes included, go to a folder you choose, such as iCloud Drive. With AI turned on, meal photos go to Anthropic to be read, and the coach's optional AI voice sends its planned reminders to be reworded.

**There are two builds.** The one I install on my phone has no account. Its Claude features only run when you switch them on with your own Anthropic key, which is kept in the phone's Keychain. Quick log's on-device reread uses Apple's model and needs no key.

**The App Store build adds accounts.** It has Sign in with Apple and subscriptions. If your own key is switched on, it still comes first. Otherwise a subscriber's AI requests pass through Forge's server to Claude, and the server keeps usage, not the requests. Sign in and purchases haven't been tested against the real server yet.

**Apple Health without double counting.** Forge reads sleep, steps, active energy, HRV, resting heart rate, weight and body fat. It writes finished workouts, weight and sleep you log. Data Forge wrote itself is not read back, so nothing is counted twice.

**Crowd-sourced food data gets checked.** If Open Food Facts calories are implausibly high or too high for the macros, Forge tries kJ first, then the macros. It normally shows a note when I log the food. In a test, Forge treated a calorie value far out of range as missing and used the kJ value without a note.

**The phone's data must always open.** A test opens a database written by the build on my phone. A model change that can't read it fails that test instead of failing on the phone. New stored fields have to be optional.

**The tutorial is kept close to the app.** The tour runs over the real app, not screenshots. The rule is that any change you can see in the app updates the tour in the same change.

Tests back that rule up where they can. They fail if a highlighted part or a section name no longer exists, or a tab has no steps. They don't catch wording that is out of date, so the tour is also audited against the app.

**The sword is drawn off the main thread.** The shader draws into its own Metal layer from a display link on its own thread, so pauses on the app's main thread don't stall it. It rests while its page is hidden, under a sheet, with Reduce Motion on, or while Forge isn't active. Settings offers Match screen, 60 fps and Low power.

**A job on my Mac keeps the phone's copy installed.** A free Apple account only signs builds for a short time. The job checks for the phone and reinstalls the latest build of main after the tests pass, and data stays across installs.

Only part of that job has been tried. The path where the phone is away works. Finding the phone when it's plugged in, and the check for whether Forge is open, haven't been tried yet.

## Results and evidence

**Forge is still in progress.** The build I use is installed on my own iPhone with the free Apple account. TestFlight for other people needs a paid developer account, which is still on the roadmap.

**Battery and speed pass (4 December 2026).** Measured on a simulator with an optimized build, the Clear Glass style with the sword, and three years of generated sample history, old build against new:

- CPU time in the five seconds after logging a glass of water: 4.1 s before, 0.7 s after.
- The daily backup on the first open of the day froze the screen for 2–3 s before. Now it doesn't freeze it.
- CPU with Home open and nothing touched: 11% before, 0% after in Forge's own style; 14% before, 3% after in Clear Glass.

Two of the causes were easy to miss. Sparky's bobbing animation redrew him on the main thread every frame, even from other tabs, and the backup read and wrote everything on the main thread. Now the bobbing is a Core Animation the system runs, and the backup works from a copy in the background.

**Sword frame rate (1 December 2026).** Shader GPU time per frame, measured on a Mac (M3) at the iPhone 17 Pro's screen size, went from 4.85 ms to about 1.5 ms. The picture stayed the same: frames compared at four moments differ by at most 0.1 out of 255.

**The first seconds after opening.** Screen recordings of the first 7 seconds on a simulator counted stalls over 50 ms after the first screen. There were 10–11 before the fix and 2–3 after.

**Control Center.** On a simulator, while Control Center was open, the sword drew 120–128 frames a second before, unseen behind the blur. Now it draws none and resumes on return.

**Backups restore exactly.** A test round-trips a backup byte for byte.

**What isn't measured yet.** The simulator can't show more than 60 frames a second and uses the Mac's GPU. So the sword at 120 frames a second, GPU load and battery use on the iPhone have not been measured.

The roadmap lists more that hasn't been tried. That includes Bluetooth sensors on real hardware, backups writing to an iCloud Drive folder and a live barcode scan through both food databases.

<section class="failure-section">

## What failed, and what I'd do differently

**Running the sword faster through SwiftUI made the whole app slow.** The sword was held to a low frame rate on purpose, to go easy on the battery, and it looked choppy. The first try at 60 frames a second drove it through SwiftUI.

The + menu hitched badly after that change. On a simulator, not the phone, with an optimized build, the Clear Glass style and one year of sample data, it hitched for 1680–1950 ms while it opened, against 46–68 ms before.

A flat-colour test found the cause. A shader that only returned a flat colour was just as slow, so the cost was SwiftUI redrawing on the main thread, not the drawing itself. It ruled out the part that looked expensive.

Moving the sword to a Metal layer fixed it there. Drawn from a render queue, the hitch came down to 39–42 ms on the same simulator. None of these timings were taken on the phone.

**Smart progression moved up the wrong thing.** My report was that it should usually move up weight, not reps, and only after two workouts, not one. It now uses a two-for-two rule, based on NSCA and ACSM 2009 guidance.

The weight goes up only after two good workouts. Once every set reaches the target reps two workouts in a row, the weight goes up by the next step that can be loaded. Short of the target, it suggests more reps instead.

The rule has guards so it doesn't add weight by accident. When the next weight is a big jump, as with light dumbbells, it asks for more reps first. It only moves up straight sets: sets at different weights, such as drop sets and pyramids, are suggested as they were.

It also handles stalls. It suggests a lighter day after a stall and a deload week when several lifts stall.

One gap is still open in the review log. With no rep range, a bad first day at a new weight can leave the next target too low.

**A new stored field broke the upgrade from older data.** Adding a plain number to the stored nutrients broke opening an older database (tried on 26 October). That is why the store-upgrade test exists, and why new fields have to be optional.

**Some things looked finished but did nothing.** A full-app review found that the backup folder and restore pickers did nothing, and that GPS runs lived only in memory. The review's bugs were fixed, each with a test where it could be tested.

The Action Button controls were another case. I reported that they didn't work. The ones that open Forge ran inside the widget and opened nothing; only Log water, which doesn't need the app, worked.

That fix was checked in the simulator with Forge closed and in the background. The roadmap keeps a list of what has been checked and what hasn't been tried yet.

**The tour fell behind the app.** The tests only check that what a step highlights still exists. An audit found wording that didn't match the screen, such as a step saying the Action Button starts dictation, and that wording was fixed.

A review of a new Home look found more. Some tour steps described widgets the new Home doesn't have. I chose which fixes to make from that review.

The fixes added tour steps for the new Home's parts and hid Home steps when their part isn't on screen. They were checked in the simulator in both looks, and a follow-up review caught steps still showing with the camera turned off, which were fixed too.

The lesson is that the rule alone isn't enough. A visible change already has to update the tour, but the tests don't enforce wording, so the tour has to be checked by hand against the screens too.

**It felt slow on the phone but not on the simulator.** Coming back from Control Center made Forge slow on my phone. The simulator didn't feel slow on either build: it has no Apple Health data and uses the Mac's GPU.

Each trip was doing too much. It reran the full "came back" refresh, and the sword kept drawing behind the blur. Now that refresh only runs after a real return and the background art rests.

The fix hasn't been measured on the phone. The next step is profiling on the iPhone itself with Instruments.

</section>

Forge has its own [Support](/forge/support) and [Privacy policy](/forge/privacy) pages.
