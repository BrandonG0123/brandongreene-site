---
title: Foot scanner for custom orthotics
summary: A personal engineering project, not a medical device. Software that turns an iPhone scan of the sole of a foot into a 3D-printable insole shaped to fit the shoe.
status: in-progress
areas: [hardware, software, research]
started: 2026-09-11
updated: 2026-12-18
featured: true
collaboration: solo
aiAssisted: Claude Code (Anthropic's coding assistant) did coding work in the sessions that built and changed the project, and Codex reviewed the changes; its reviews found bugs that were then fixed and tested. When a review is started by hand, a Claude Code session reads an insole's review packet and answers its questions, without ever editing the insole; a fully automatic review hasn't been tried. Having Claude generate the insole's shape was rejected as a dead end.
links: []
model:
  src: /models/footscan-calibration-object.stl
  description: The footscan calibration object, a 150 by 70 by 35 millimetre block with a dome, a ramp and two terraces, shown as a glowing wireframe.
  caption: The calibration object, 150 × 70 × 35 mm. It gets 3D printed, measured with calipers, and then scanned, so the scanner's error can be checked against a shape whose true dimensions are known.
---

## The problem

I wanted to find out whether a phone scan of a foot can become a printed insole that fits the shoe, with honest measurements behind it.

The deliverable is the scan-to-device pipeline, not a single insole. The plan was to prove the measurements repeatable before doing any CAD.

The weak link may be the scan itself, not the software. A phone's 3D model usually closes a gap it never saw with a guessed surface, and no test for holes or open edges can see it.

## What I built

Three parts work together: an iPhone app, a studio on my own computer, and an insole generator.

- **The iPhone app** scans with Apple's Object Capture. It lets you finish only once every side has photos. It can scan the sole with the knee bent or with the legs flat, a foam print of the foot, the shoe's own insole, a whole foot, or the calibration object. For a sole scan, a helper moves the phone round the foot.
- **The studio** is a web app that runs on my own computer. It holds the research library, makes insoles, shows them in 3D and compares two scans. The person being scanned gets a separate page that asks them to confirm the safety points first and has a break-in guide.
- **The insole generator** writes a 3MF for the slicer, an STL, a clinician summary sheet with a sign-off block, print notes, and a full-size paper template to try in the shoe before a long print.

There's also a printed scan mat for scanning from ordinary photos. Its markers turn photos into millimetres and tell the software where the camera was. A bar on it gets measured with a ruler before scanning, which catches printers that quietly shrink the page. It hasn't been tried on a real printed mat yet.

A first version of a printed clog with the footbed built in exists as well. It's untested: nothing from it has been printed or worn.

## How it works

**Scan the sole, not the standing foot.** A foot standing on the floor hides its sole, and Object Capture invents an underside. So the app scans the sole facing up, or a foam print of it.

**Reading the scan.** The studio levels the model, sets the floor from the heel and both sides of the ball of the foot, works out which end is the heel, and trims off the leg.

**Refusing bad scans when they arrive.** A sole scan is refused if a whole end of the foot is missing (the toe end or the heel), if it's torn near the floor, if it's much shorter than the other foot's scan, or if the forefoot is rolled onto one edge. The phone then shows steps for scanning again.

A rolled forefoot matters because filling under the raised side would build in a wedge, and a first fit never adds one.

The limits for a missing end were set on synthetic test feet, not real ones. A first run on four real scans didn't prove them.

**Missing toe tips are only noted.** Looking down at a sole that faces up, the phone sees the underside of the toes but not their tips. Object Capture then closes the model there with a guessed top that meets the sole in a thin edge, short of where the toes really end.

The studio doesn't refuse a scan for missing toe tips alone. If the scan passes the other checks, the studio keeps a note with it. When I make an insole, the studio says the scan reads short and tells me to check its length with a ruler. The original toe-tip check flagged both real sole-up scans. The left scan is still refused on arrival because it reads much shorter than the right. I haven't rerun the revised toe-tip measurement on those scans or tried the extra scanning step on a real foot.

**The shape.** The insole's top is built from the scanned underside of the foot. Where the scan didn't see the sole, the insole stays flat: unseen sole is never guessed upward.

The studio's default top started as a smooth designed footbed: a heel cup and an arch ridge drawn to look like a footbed, with only the arch's height and where it peaks measured from the scan. Those drawn parts are a judgment, and the summary sheet says so.

Since then, more of the default top comes from the scan. Across the midfoot, on both the inner and outer sides, it follows the scanned sole, just under it. Under the arch it stays at the unloaded arch's own height, never above it: pushing it higher would be a correction, which a first fit doesn't make.

Along the inner side of the arch, a wall leans up the inside of the shoe. Where it goes and how far it reaches are judgments; its height comes from the scan. At the ball, the top follows the scanned sole's sides up to the stock insole's height, and the middle of the ball stays flat.

A plain scan top, the sole set 1 mm below and lightly smoothed, is still an option.

**The outline belongs to the shoe.** The insole has to go into the shoe the way the stock insole came out. So its outline comes from the shoe (a scan of its stock insole, or one fixed generic insole shape), and only the top comes from the foot.

That keeps an error in the scan's size out of the outline only when the shoe sets the size: a saved shoe, or the shoe's insole length typed in. With neither, the generic shape is sized from the scanned foot, so a scan that reads short makes a short insole. The summary sheet then says it was sized from the scan and asks for the shoe's length. No saved shoe exists yet.

**Built like a commercial insole.** Commercial custom insoles are a firmer shell under a soft top cover, so this one is too. The shell is printed in TPU, and a soft cover, not printed, is cut from a sheet with the paper template and glued on.

The arch zone can be printed denser than the rest without changing its shape, but only through a second step. A separate tool turns the plain 3MF into a Bambu Studio project with TPU settings, and adds a denser block over the arch zone. The plain file, in Bambu Studio or any other slicer, prints the whole insole at one density, and the print notes and the sheet say so. The project's settings are starting points, not yet checked on a printed insole.

The bottom is flat on purpose: it prints without supports, and the TPU bends into the shoe.

**Before anything is printed.** An insole can get a review packet: its files, its numbers, pictures of it against the foot, and plain arithmetic tests, each marked PASS or FLAG. The tests cover the right foot, no posting, fill within the cap, the printer's bed and the summary sheet.

When the studio runs with its review option on, it writes the packet for each new insole by itself. Otherwise the packet is made by hand with one command.

Writing a packet isn't the same as reviewing it. The review is started by hand: a Claude Code session opened in the project lists the packets nobody has answered, and on request reads one, looks at its pictures and the summary sheet, and answers each question in writing. It never edits, rescales or rebuilds the insole.

A fully automatic mode, which would hand every waiting packet to Claude without anyone starting it, exists but hasn't been tried.

A separate tool reads the sliced file before it goes to the printer. It checks the model's extruding moves: that they stay on the bed and within the filament's temperature and flow limits. The printer's own start and end sequences are left out.

That tool isn't proven yet. It hasn't been run on a file sliced by Bambu Studio itself, and nothing it has passed has been printed.

## Results and evidence

**There is no repeatability or accuracy number for the scanner yet.** Those can only come from real captures.

The calibration object above is how the scan's own accuracy gets measured: print it, measure it with calipers, then scan it with the app. Some published tests measure accuracy end to end. They scan a real foot with a phone or scanner and check the results against calipers or a reference scanner. I have nothing to set beside that yet.

What has been measured:

- **The software alone, on synthetic feet.** There are 72 computer-made test cases with known shapes, damaged the way phone scans are, and none failed. What's measured is the height of the sole above the floor, at every point more than 8 mm in from its edge, so the edge itself isn't in it. On the 26 noisy cases, 95% of those points came out within 0.92 mm of the true height. The outline's length is checked separately: on the noisy cases it read 0.1 to 2.0 mm long. That shows the processing isn't the weak link. It says nothing about how accurate a real phone scan of a real foot is.
- **Catching incomplete scans.** The test set was one real scan, four copies of it with a known part cut out, and two rebuilds known to have lost the heel. The software's own warnings got all seven right, up from five before two new checks were added.
- **Same scan, same insole.** Made three times from one real scan, every file came out identical byte for byte, both in a cloud Linux container and on my Mac. The first run of this test found that they weren't: a 3MF is a zip file, and zip stamps each entry with the time it was written. Entries now carry a fixed date.
- **Tests that catch broken code.** In the printed clog generator, 29 deliberate changes to the code were tried one at a time, and each one made a test fail.

Whether two scans of the same foot agree is the next measure. It needs three sole-up scans of one foot in a row, which haven't been taken.

| # | Phase | Status |
|---|---|---|
| 0 | Measurement protocol and repeatability study | Built — awaiting real data |
| 1 | Marker board and guided capture page (plus the LiDAR path) | Built — untested on a real printed mat |
| 2 | Reconstruction and accuracy study | Built — awaiting real scans |
| 3 | Landmark viewer | Built — awaiting real scans |
| 4 | Insole generator: first fit built; posting and zonal lattice not started | First fit built — tested on synthetic feet only |
| 5 | Lattice coupon compression testing | Not started |
| 6 | Pressure validation | Not started |
| 7 | Fit iteration and writeup | Not started |

The statuses are copied from the project's own phase table. Its Phase 4 line says synthetic feet only, but the insole notes also record pairs made from a real scan and printed. Those are below. The fit log has no revisions yet: it says Phase 0 has to pass before the first one.

<section class="failure-section">

## What failed, and what I'd do differently

**The designed insole came out "basically a flat slab".** I printed the smooth designed version and put it beside my first print, which followed the scan directly and was much more snug. The shoe-shaped outline stopped at the edge of the arch, and the rest of the arch hung past it. The top now follows the scanned sole across the midfoot, and a wall leans up the inside of the shoe along the arch.

**The next print was too low and too soft.** Its arch was "still pretty low": the top was held under a smoothed line that sat well below the sole where it rises steeply. Standing on that print, I felt no support at all. The shape was there, but the light infill gave under my weight. The top now follows the scan more closely there. In the Bambu Studio project, the arch zone now prints denser than the rest; the plain file still prints at one density. Nothing printed the firmer way has been stood on yet, so how firm is right isn't known.

**Snug, or fits the shoe.** My first print, cut to my foot's own outline, was the most snug but didn't fit a shoe. The later ones fit the shoe. I asked for the middle ground between the two. Measured against the first print on the same scan, the newer shape already matched it from the heel to the middle of the arch but fell short in two places. The front of the arch and the heel's outer rim were changed after that.

**Rebuilding scans on the Mac was a dead end.** The phone's photos were rebuilt on the Mac several different ways. Every rebuild lost the underside of the heel. The phone's own model stays the source, and a plain test now warns when the heel looks missing.

**Having AI draw the shape was a dead end too.** Having Claude generate the sole shape was rejected: there was nothing to measure it against, and it couldn't be explained on the clinician sheet.

**Printing at a length with no source.** Pairs were printed at a working length that nothing recorded a source for, and the review flagged their length every time. The length now comes from the shoe maker's size chart, and a ruler on the stock insole would confirm it.

**Skipping the small test piece.** The generator writes a short arch trial piece to print before a whole insole. Its notes didn't say where it goes under the foot, so I printed the whole insole instead. The notes say so now.

**The order.** My plan was to prove the measurement repeatable before any CAD. The insole work ran ahead of that. Phase 0 is still waiting on real data, so there are no repeat scans yet to say how much of an insole's shape is noise.

</section>

## Scope and safety

This is a personal engineering project. It is not a medical device and is never presented as one.

It does not diagnose, treat or prevent any condition. It is not equivalent to, a substitute for, or comparable to a prescribed orthotic.

The project's safety rules are requirements, and no later revision softens them, even if I ask. The person building the device is also the person most motivated to skip them.

- Every insole is a first fit: no posting and no correction.
- Nothing is worn for tennis or any sport until a podiatrist, sports-medicine physician, physical therapist or certified athletic trainer has reviewed it and signed the summary sheet. Without that, it's walking only.
- Break-in is walking only, on a schedule the scan page shows. A clinician may replace it; nobody else may shorten it.
- The skin of both feet gets checked after every session.
- Any new pain, numbness, tingling or burning, existing pain getting worse, or a skin finding still there the next day means stopping at once and not wearing it again until it has been reviewed.
- The printed clog is for walking and casual wear only, whoever signs.
- Any result is one person, unblinded: a case study, not evidence that it works.

A device that changes how load travels through the leg can move a problem from the foot up to the knee, hip or back, and tennis loads it far harder than walking does. That's why these rules exist.
