---
title: "Hushwick and Wickmere: two small Roblox town games"
summary: Two Roblox games for one to twelve players, each set in a small town with one odd rule. Both are built, neither is public, and people haven't playtested them yet.
status: in-progress
areas: [software]
started: 2026-12-17
updated: 2026-12-17
featured: false
collaboration: solo
role: Deciding if and when either game goes public. AI built both.
aiAssisted: "AI built both games. ChatGPT wrote them, and Claude ran and checked the work."
links: []
hero:
  src: ./hushwick.png
  alt: Hushwick at dusk. A tall clock tower with a glowing yellow face stands in the town square, between two round trees and houses with lit windows.
  caption: Hushwick's square at dusk. Drawn by the project's own preview tool from the game's town plan. It isn't a screenshot from Roblox.
---

## The problem

Each game starts from one made-up rule for a town. In Hushwick, nobody may be seen standing still. In Wickmere, every shadow needs a home before sunset.

Tests can show that a round can be won, that no path is blocked and that rushing doesn't work. They can't show whether a new player understands the rule, or wants a second round. That takes people, and it hasn't happened yet.

## What's built

**Who made what.** ChatGPT wrote both games, and Claude ran and checked them. Nothing goes public without my yes.

**Hushwick.** You have five errands: post a letter, water a plant, ring the bell, fix a lamp and borrow sugar. Each one means standing still for four seconds, in a town where the neighbours watch for exactly that.

Lines on the ground show where they're looking. Stand still in view for 1.35 seconds and you get a warning. Three warnings and you join the neighbours, where you can help by bumping into a watcher to turn them away. A round lasts up to 175 seconds.

**Wickmere.** Five living shadows need to reach the doors that match them: a cat, a lamp post, a tuba, a tall man and a peacock. They can only walk in the dark, and the streets are full of sunny gaps.

<figure>

![Wickmere near sunset. A black cat with green eyes waits on a purple strip of shade, beside a striped awning and a round brass plate. Terraces climb behind it towards a low sun and a giant pair of open shears.](./wickmere.png)

<figcaption class="mono-label">Pounce the cat at the first awning in Wickmere. Also from the project's preview tool, not from Roblox.</figcaption>
</figure>

Standing on a brass plate turns an awning, a mirror or a lantern, which moves the shade. The job is to line up one dark path along each street before its shadow gets there. If all five are home within 150 seconds, everyone who helped wins.

**Rounds that change.** Hushwick takes turns between dusk, a parade that hides you, a misty round with a pup that follows you, and a mayor who watches from a balcony. Wickmere has passing clouds, balloons, and evenings when some shadows wear the wrong shape.

**Made for different players.** Both are written for touch, keyboard and controller, and both have a button that cuts the camera sweep and decorative movement.

## How it works

**The games are built from code.** Each town has a file for its words, colours, timings and streets, and a separate file for its rule. A build step turns them into a file that Roblox Studio can open. The two games share the code for rounds, movement checks and saves.

**The server decides.** It checks each player's movement, works out who was seen and what counts, and keeps the score. A player's own device never sends the game a command.

**Saves can fail without stopping play.** The games keep a best streak and a total of wins. If saving doesn't work, the game says "Not saved" and carries on.

**A starter for more towns.** One command makes a new town from a sentence. For now the result is a copy of Hushwick's errands with a new title, rule card and colours. The sentence doesn't turn into a new kind of game, so that part still has to be written.

## Results and evidence

**There are no players yet, so there are no player numbers.** These come from the project's own tests. All 24 passed on 22 December 2026.

- **Both towns can be finished.** A test walks a grid over each built town and checks that all five stops can be reached from the start.
- **Hushwick with bots, 200 rounds.** A careful bot finished all 200, one that makes mistakes finished 117, and one that stops the moment it arrives finished none.
- **Wickmere with bots, 200 rounds.** A bot that plans ahead won all 200, one that waits for trouble won 188, and one that rushes off too early won none.

The bots use the games' real rules and clock. They say nothing about what a person would do.

**Wickmere's time limit was picked with a simulation.** In a separate timing model, many of the bots that wait for trouble ran out of time at 145 seconds. At 180, even most of the ones that rush got there. The limit is 150.

<section class="failure-section">

## What failed, and what's still open

**Hushwick outgrew its limit for phones.** The first version had to stay under 1,600 fixed parts, and it used 1,380. The more detailed second version has 3,186, and the limit went up to 3,200. That limit is an estimate. Frame rate, memory and heat haven't been measured on a phone.

**Some checks couldn't run where the code was written.** The tools that build and inspect the real Roblox files were blocked there, so Wickmere was first written without them. Those checks have run since, and they pass.

**There's no sound.** Wickmere has a list of the sounds it needs. Both games stay silent until there are recordings I own.

**The playtest is next.** There's a sheet for the first one: ten steps in Roblox Studio, about five minutes for each town, with two players. After that come a phone, saving, and watching what a new player does in the first ten seconds.

Publishing is a separate step that only I can do. There's no release date.

</section>
