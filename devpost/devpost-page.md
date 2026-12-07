# Devpost page: Clearance

Paste each part into the matching Devpost field. Images use raw GitHub links to this public repo, so they show once this folder is pushed. Gallery slides are in `devpost/img/gallery/` (upload them in number order). Rebuild them with `python3 devpost/make_gallery.py` and the figures with `cd tools && npx tsx eval/figures.ts`.

---

## Project name

Clearance

## Elevator pitch (tagline)

Keep your ladder 10 ft from the power line. Clearance, a Lens for Snap Spectacles, measures the line with five pinches and draws where that is, on the ground.

## Gallery (upload in this order, with these captions)

| # | File | Caption |
|---|---|---|
| 1 | `01-clearance.png` | Clearance: the 10 ft rule, drawn on the ground for your ladder. |
| 2 | `02-problem.png` | 809 US workplace deaths from overhead line contact, 2011 to 2024 (ESFI). Often the line was in plain sight. |
| 3 | `03-gap.png` | The rule is 10 ft. Agencies say that distance is hard to judge by eye. |
| 4 | `04-measure.png` | Five pinches: two pole feet, three looks at the wire. |
| 5 | `05-fit.png` | The engine fits the wire from head rays only, with an error bar. |
| 6 | `06-bands.png` | Red, amber, clear, from the uncut film take. |
| 7 | `07-bands-plan.png` | The bands for an 8 m ladder, computed from the film's pinches. |
| 8 | `08-tip.png` | "What if it tips?": a ghost ladder falls and sparks at the sleeve. |
| 9 | `09-ladders.png` | Same spot, three ladders, three answers. |
| 10 | `10-why-red-amber.png` | Why red and why amber, in one slice. |
| 11 | `11-carry.png` | Carrying the ladder in, the hum rises and peaks in red. |
| 12 | `12-incidents.png` | Five documented ladder contacts, replayed: each is red or amber. |
| 13 | `13-accuracy.png` | How steady the aim must be, simulated. |
| 14 | `14-proven.png` | LEAF in Lens Studio: 9 of 9 pass. Not yet worn on glasses. |
| 15 | `15-built.png` | A blind engine, a thin Lens, tests that grade it. |

## Video

The 2:05 film (`devpost/film`, one uncut real-time take of the Lens in the Lens Studio preview of the Spectacles display). Upload to YouTube and paste the link.

---

## About the project

![Clearance](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/01-clearance.png)

## Inspiration

Picture Dev. He paints houses and fixes gutters, mostly on his own, with an 8 m (26 ft) extension ladder. A distribution line runs past the house he is working on today. Every rule he has heard says keep the ladder 10 ft from the line. He looks up at a wire about 7 m above him and guesses where 10 ft ends.

Dev is a persona, but the guess is real, and so are the numbers:

- Overhead power line contact is the leading cause of US workplace electrical deaths: **809 deaths from 2011 to 2024, 49% of all electrical deaths at work** (ESFI). In many of these cases the line was clearly visible (ESFI).
- NIOSH's review of its fatality investigations found that ladder contacts usually happened **while the ladder was being raised, lowered or moved** (NIOSH 2007-155).
- OSHA's rule for people who are not line workers is **10 ft (3.05 m)** from lines up to 50 kV, for them and for the longest conductive thing they hold (1910.333(c)(3)).
- Safe Work Australia, Ireland's HSA and Safe Electricity each say that distance is **hard to estimate by eye**.

What exists today: guessing, or a cable height meter that lists at GBP 385 ex VAT at one UK retailer and reads the height only from directly below the cable (Suparule 600E). Neither tells you where on the ground your ladder can stand.

Spectacles are on your head already, see the street, and know where you are looking. That is enough to measure a line and paint the answer on the ground.

![The problem](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/02-problem.png)

## What it does

![Red, amber, clear](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/06-bands.png)

- **Measure with five pinches.** Look at the foot of each pole and pinch. Look at the wire and pinch, three times. The Lens never sees the wire: it fits it from where your head pointed.
- **A sleeve round the wire.** 10 ft, plus twice the measuring error, plus 30 cm for sag, drawn in from pole to pole.
- **Bands on the ground, for your ladder.** **Red:** stand the ladder up here and it reaches the sleeve. The card says "Call your utility." **Amber:** it would reach the sleeve if it tipped. **Clear:** the card says by how much, for example "Clear of the 10 ft rule by 4.2 m (13 ft) (+/-0.9 m)", with the error already counted.
- **A ring under your feet** takes the colour of where you stand. The world answers first; the card confirms in one line.
- **What if it tips?** From amber, a ghost ladder falls toward the line and sparks where it meets the sleeve.
- **Change the ladder.** 6, 8 or 10 m. The bands and the number change with it.
- **Carry the ladder.** The card gets out of the way, and a hum from the line starts at the amber edge and rises to full in red.
- **Metres first, feet in brackets,** everywhere.

![Five pinches](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/04-measure.png)

![What if it tips](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/08-tip.png)

## How I built it

**Design brief first.** Before any Lens code I wrote a one-page contract: one persona, the sourced problem, and five done criteria, each with the test that checks it. Every outside number on this page comes from one list of checked sources in the repo (`docs/kit/EVIDENCE.md`), and nothing else is cited.

**A blind engine in plain TypeScript.** `Assets/Scripts/Core/` has no Lens calls at all. The same files run inside the Lens and in Node, where 143 unit tests (vitest and fast-check) grade them. It does four things:

1. **Fit.** Two pole-foot rays meet the floor plane; three wire rays meet the upright plane through the two poles. A catenary goes through the points, and 300 simulated re-aims at 0.75 degrees give its error (sigma). The film's pinches gave a 16.0 m span, lowest point 6.9 m, sigma 44.9 cm.
2. **Sleeve.** Radius = 10 ft + 2 sigma + 30 cm for sag. In the film: 4.2 m.
3. **Bands.** For each 10 cm square of ground: red if a ladder standing there comes within the sleeve; amber if it would when tipped toward the line; clear otherwise. For an 8 m ladder at mid-span: red 4.2 m (14 ft) each side, amber out to 10.1 m (33 ft).
4. **Hum and tip.** A hum gain from where you stand, and a tipping ladder that sparks where it enters the sleeve.

![From five head rays to a wire with an error bar](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/fig-measure.png)

*The film's five pinches, run through the engine. Left: the rays from above. Right: the fitted wire (red), the stand-in wire (dashed, under the red) and the sleeve.*

![Why red, why amber](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/fig-ladders.png)

*A slice square to the line. Solid ladder: stood at the red edge it just touches the sleeve. Dashed: stood at the amber edge it can tip into it. A longer ladder widens amber far more than red.*

**The engine is blind, on purpose.** The preview yard has a stand-in wire, and exactly one file knows where it is. A unit test fails if the engine imports anything outside its own folder, or if anything but the LEAF tests mentions that file. LEAF's BLIND scenario moves the real wire 100 cm after measuring: the sleeve stays put, and follows only when you measure again.

**A thin Lens.** `Assets/Scripts/Lens/` turns pinches (Spectacles Interaction Kit) into rays, draws the sleeve, bands and ring as code-built meshes with additive glowing lines, and shows the card with Spectacles UI Kit (a dark BackPlate, a coloured status word, one line, at most two buttons). The type is Atkinson Hyperlegible Next, which keeps 0 and O, and 1, l and I, apart.

**Agentic build over the Lens Studio MCP.** An AI coding agent (Claude Code) drove Lens Studio 5.25.1 end to end through its MCP server, with no manual editor work: scene-graph and asset mutations over `scene-graphql` and `asset-graphql`, Editor API calls through `ExecuteEditorCode`, TypeScript recompiles, preview control, runtime capture and LEAF runs. Every tool call is logged with how it was verified in `docs/BUILD_LOG.md`, and 59 design decisions are dated in `docs/DECISIONS.md`.

**Closed-loop testing and build audit with CLAD.** LEAF, CLAD's test framework, gates the build in the preview: 10 scenarios, one per acceptance criterion in the brief. A red scenario sends the agent back through build, test, fix. Two fixes came out of that loop: BLIND's probe now reads mesh vertices instead of bounds (D36), and the band rebuild keeps its storage, which cut the worst frame after a ladder press from 18 to 73 ms to 6 to 21 ms (D56). CLAD's `live-lens-tester` agent authored and ran the tenth scenario, CARDRING, for done criterion 5: on red, amber and clear ground, the card's status colour matches the ring at your feet and the band's colour token exactly. CLAD's `specs-audit-build` skill then ran its `step-audit-static` and `step-audit-runtime` agents over the finished Lens: static checks on scripts, inputs and assets, live checks on scene structure, save state and logs. Every input is wired, every asset accounted for, and the log has no Lens errors. Of 4 rule findings, the theme-order one is fixed (ThemeManager now loads first). The other three concern text layout (hand-placed card text instead of a UI module, plain-text ground signs, a stand-in label) and are triaged with reasons in `docs/clad/2026-12-08-audit-build.md`.

**The film is one uncut take.** A small director script walks the preview head along a path of 26 poses. Each of the 12 actions (pinch, press a button, put the ladder down) fires only when the head has sat on its pose, so the editor and Lens clocks never need to agree. Nothing in the take is edited or sped up.

## Done criteria and how they were checked

| # | Criterion | Check | Measured |
|---|---|---|---|
| D1 | Five pinches give a wire whose lowest point is within 20 cm | LEAF C1, unit fit tests | 0.00 cm with exact aim (sigma 34.2 cm). Simulated at 0.75 degrees of aim error, 6 m from the bases: median 15.6 cm, 95th percentile 47.3 cm |
| D2 | Red where a standing ladder reaches the sleeve, amber where a tipping one does | LEAF C2, C3; unit band tests | Painted bands agree with the distance maths at 10,000 points in 6 set-ups (100.000%). Amber width 1457 / 1972 / 2444 cm for 6 / 8 / 10 m |
| D3 | Documented incident geometries come out red or amber | Unit replay of five cases; LEAF FACE | MI FACE Case 26, Maine FACE 0203, NIOSH Case 2: red. OSHA townhouse, both readings: amber. FACE upright margin -321.4 cm |
| D4 | Moving the wire after measuring does not move the sleeve; measuring again does | LEAF BLIND | Sleeve moved 100.0 cm, only after re-measuring |
| D5 | The card shows red, amber or clear, matching the ground ring | LEAF CARDRING (written by CLAD's LEAF agent) | Pass: "Too close", "Tip reach" and "Clear" each match the ring's colour at 1, 7 and 12 m. Reading it on real glasses: **feel unproven** |

![Five documented ladder contacts, replayed](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/fig-incidents.png)

*Wire height, ladder length and where the ladder stood come from the NIOSH, state FACE and OSHA reports. 10 ft rule only.*

![What is proven](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/14-proven.png)

**LEAF, in Lens Studio 5.25.1, preview set to SPECS 27.** Run Y (8 Dec) passed CARDRING and C1 to CARD; PERF missed its 2 ms band-rebuild budget (4.6 and 5.5 ms) with the Mac at 10% battery in Low Power Mode and a load average of 45, as it did in run U (`docs/leaf/2026-12-08-preview-runs.txt`). Run X (7 Dec), the last with the Mac on normal power, passed 9 of 9: C1 error 0.00 cm, FACE margin -321.4 cm, PERF band rebuild 1.784 ms (budget 2 ms) and fifth sighting 31.48 ms (budget 50 ms). In runs Q to X every round of C1 to CARD passed. PERF failed twice in run U, with the Mac on battery in Low Power Mode, and did not finish in run T while the Mac slept; both are recorded in `docs/PERF.md` and not counted as passes.

## Challenges I ran into

- **The recorded Spectacles frame is only about 31 degrees wide.** The card I first sized for reading at 80 cm filled it, and looking down it covered the whole view. I rebuilt the card as one status word, one line and two buttons, and made it walk with the head so the eye never passes through it (D57). Readability on real glasses is still unproven.
- **Seven failed takes.** Takes 1 to 7 missed pinches, put poles inside buildings, or drew the sleeve as a curtain of rings. Timing actions by clock failed because the editor and the Lens drift apart; an in-Lens camera rig failed because the preview draws the street from the device pose, not the Lens camera. What worked: the editor walks the head, and the Lens acts only when the head sits on an action's pose (D59).
- **A test that failed for the wrong reason.** BLIND failed its first round because its probe read mesh bounds, and in Lens Studio 5.25.1 the bounds of a code-built mesh always take in the origin. The probe now reads vertices. No threshold changed (D36).
- **Speed inside Lens Studio.** The band rebuild took 36.6 ms in Lens Studio's JavaScript engine against 0.45 ms in Node. Keeping band storage between rebuilds and cutting allocation brought it to 1.70 to 1.78 ms, under the 2 ms budget (D54 to D56).
- **How good is a head aim?** Nobody has measured it on Spectacles. I assumed 0.75 degrees and simulated 2,000 tries per point. With ordinary sag and the pole feet pinched from 6 m, the full 10 ft is kept in 99.6% of tries at that wobble, and in 76% at 1.5 degrees. A sighting that disagrees with the rest is flagged, and the card offers Undo.

![How steady does the aim need to be](https://raw.githubusercontent.com/rahulgunwanistudy-2005/Clearance/main/devpost/img/gallery/13-accuracy.png)

## Accomplishments that I'm proud of

- An engine that measures a power line from five head rays and never sees the wire, with a test that proves it stays blind.
- Five documented ladder deaths replayed through it: each one comes out red or amber.
- 9 of 9 LEAF scenarios passing inside Lens Studio, and 143 unit tests in Node.
- A film that is one uncut, real-time take, where every pinch is the Lens doing its job.
- Every number on the card has its error with it, and red always says "Call your utility."

## What I learned

- Show the answer in the world, then confirm it in words. The ring under your feet does more than any sentence on the card.
- A small display changes the whole design. On a 31 degree frame, one word in the right colour beats a paragraph.
- Keep the engine away from the engine's test data. Making it blind forced every result to come from the head rays, the same as it will on glasses.
- Write down why. 59 dated decisions made it possible to change course quickly without losing what the earlier choice was protecting.

## What's next for Clearance

- **Wear it.** Run it on Spectacles outdoors, measure real head aim, and test whether people read the card and act on it first time (D5).
- **Pole feet from World Query** on the glasses, instead of a flat floor.
- **More than one wire,** and sloped ground.
- **Talk to the people who do this work:** painters, gutter fitters, tree crews and the utilities they would call.

## Limits

Clearance is a measuring aid; it does not replace the utility. It measures one span between two poles on flat ground. The 10 ft rule used is for lines up to 50 kV; it cannot tell the voltage. Full list: `docs/LIMITS.md`.

---

## Built with

lens-studio, lens-studio-mcp, clad, leaf, snap-spectacles, spectacles-interaction-kit, spectacles-ui-kit, typescript, vitest, fast-check, node.js, python, pillow, ffmpeg, claude-code

## Try it out

- https://github.com/rahulgunwanistudy-2005/Clearance
