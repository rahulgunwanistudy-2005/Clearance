# Clearance

A SPECS Lens that measures an overhead power line from where your head points, then shows where a ladder can stand outside the 10 ft rule.

> **Status, 7 Dec 2026.** The engine is built and tested. The Lens runs in the Lens Studio 5.25.1 preview, and all 9 LEAF scenarios pass there, 3 rounds each, including PERF, which times the engine inside Lens Studio. It **has not been run on the glasses**.

## Film

A 2-minute film shows one uncut, real-time take of the Lens in the Lens Studio preview of the Spectacles display, on a sample street with stand-in poles and line: five pinches, the sleeve and bands, red under the line, amber and the ghost-ladder tip, clear further back, ladder changes, and carrying the ladder in. How it was made, and how to rebuild it: [devpost/film](devpost/film/README.md) (D59).

| Sleeve | Red | Amber | Green |
|---|---|---|---|
| ![Sleeve round the line](docs/img/film-sleeve.jpg) | ![Red card](docs/img/film-red.jpg) | ![Amber card](docs/img/film-amber.jpg) | ![Green card](docs/img/film-green.jpg) |

## Why

Overhead power line contact is the leading cause of US workplace electrical deaths: 809 from 2011 to 2024. In many of these cases the line was clearly visible ([ESFI](https://www.esfi.org/workplace-safety/workplace-injury-fatality-statistics)). OSHA's rule for people who are not line workers is 10 ft from lines up to 50 kV, for them and for the longest conductive thing they hold ([1910.333(c)(3), as quoted by EC&M](https://www.ecmweb.com/safety/shock-electrocution/article/20898276/the-case-of-the-ladder-and-line-collision)).

## What it does

1. Look at the foot of each pole and pinch.
2. Look at the wire and pinch, three to five times.
3. Rings appear round the wire at 10 ft, plus twice the measuring error, plus 30 cm for sag.
4. The ground shows bands for your ladder. **Red:** standing it up here reaches the sleeve. Call your utility. **Amber:** tipping over from here reaches it. **Green:** neither.
5. Carrying the ladder, you hear a hum from the line that rises as you near it.
6. "What if it tips?" drops a ghost ladder from where you stand.

## The engine is blind

The engine gets head rays and nothing else. The preview yard has a stand-in wire, and only one file knows where it is. A test fails if the engine imports anything outside its own folder, or if anything but the LEAF tests mentions that file.

## Logic proven

Run in Node on 3 Dec 2026. Numbers come from the commands below.

| What | Result |
|---|---|
| Tests | 137 pass |
| Line coverage of the engine | 99.77% |
| Painted bands against the distance maths, 10,000 points, 6 set-ups | 100.000% agree |
| Four real fatal ladder cases (EVIDENCE F1 to F4) | Red, red, red, amber |
| Lowest point of the wire, simulated, 0.75 degree aim error, 6 m from bases, 2,000 trials | Median error 15.6 cm, 95th percentile 47.3 cm (a = 1800) |
| Sleeve covers the true wire in those trials (strict test) | 99.2% |
| Band rebuild | 0.45 ms median. The first one took 3.5 ms, over the 2 ms budget |

![Accuracy against aim error](docs/figures/accuracy.png)

The four cases assume the ladder foot was set by the 4:1 rule. The test names say so.

### LEAF, in the Lens Studio preview

Run on 7 Dec 2026 in Lens Studio 5.25.1, Preview set to SPECS 27, Interactive. Results are copied from the Lens Studio log ([docs/leaf](docs/leaf/2026-12-07-preview-runs.txt)).

| Scenario | What it checks | Result, 3 rounds (Q, R, S) | Value logged |
|---|---|---|---|
| C1 | Lowest point of the fit within 20 cm of the real wire | Pass, pass, pass | Error 0.00 cm, sigma 34.2 cm |
| C2 | 8 m ladder: red with a move hint at 1 m, green at 10 m | Pass, pass, pass | Move 303 cm; tip margin 11.7 cm |
| C3 | Amber band shrinks for a 6 m ladder, grows for 10 m | Pass, pass, pass | Widths 1457, 1972, 2444 cm (from vertices, D42) |
| C4 | Carrying from green to red, the hum only rises and peaks in red | Pass, pass, pass | Gain 0.000 to 1.000, peak in red |
| C5 | A tip from amber sparks within 3 s, from green none | Pass, pass, pass | Sparks after 1.52 to 1.55 s |
| FACE | MI FACE Case 26 (2003) set-up must be red | Pass, pass, pass | Upright margin -321.4 cm |
| BLIND | Raising the real wire 100 cm moves nothing until re-measured | Pass, pass, pass | Sleeve moved 100.0 cm |
| CARD | The ladder button is not a measuring pinch | Pass, pass, pass | Ladder 1000 cm |
| PERF | Band rebuild under 2 ms and fifth sighting under 50 ms, timed in Lens Studio's own JavaScript engine | Pass, pass, pass | Rebuild 1.70 to 1.78 ms; fifth sighting 43.1 to 44.9 ms ([PERF.md](docs/PERF.md)) |

BLIND failed in the first round because its probe read mesh bounds, which in 5.25.1 always take in the origin. The probe was changed to read vertices; no threshold changed (D36). Since then 24 rounds have run, 195 of 195 passing ([docs/leaf](docs/leaf/2026-12-07-preview-runs.txt)). After the preview helpers were removed, run T passed all 9: C1 to CARD first, and PERF on a rerun with the lid open (the first try stalled while the Mac slept with its lid closed). On the D56 code (band storage kept between rebuilds), C1 to CARD passed in run V, and PERF passed 4 of 6 times in runs U: the two failures came while the Mac ran on battery in Low Power Mode with a load average of 28. With Low Power Mode off, still on battery, it passed 3 of 3 in run W, with the rebuild at 1.91 to 1.99 ms, close to its 2 ms limit ([PERF.md](docs/PERF.md)). C1 aims at the exact true wire points, so its 0.00 cm says the plumbing is right, not how well a person aims.

Run X, 7 Dec 2026, after the card redesign, the lighter sleeve and the film rig (D57 to D59): 9 of 9 passed. C1 error 0.00 cm (sigma 34.2), FACE upright margin -321.4 cm, PERF rebuild 1.784 ms, fifth sighting 31.48 ms. Unit tests: 143 pass.

LEAF presses the pinch in code. The real hand path was checked once by hand with Lens Studio's simulated hand: five pinches took the Lens from start to ready, and the Undo and ladder buttons worked without counting as pinches (D43).

The card before the D57 redesign, in the preview yard:

| Red | Amber | Green |
|---|---|---|
| ![Red card](docs/img/preview-red.png) | ![Amber card](docs/img/preview-amber.png) | ![Green card](docs/img/preview-green.png) |

Every number on the card is in metres, then feet in brackets (D46). The type is Atkinson Hyperlegible Next (D45).

World signs float above the card on a thin stalk from their ground spot, so the head-fixed card never hides them (D44, D50). The edge arrow is pushed out of the card's outline as seen from the eye (D40). When the arrow would sit on a world sign, the sign hides until the arrow moves off it (D52). Looking 50 degrees off the line toward a pole, with the amber card up, the arrow shows and the pole sign behind it is hidden:

![Edge arrow at a diagonal, pole sign hidden behind it](docs/img/preview-pole-sign.png)

![Sleeve rings and bands from above](docs/img/sleeve-bands-iso.jpg)

## Feel unproven

- How steady a head aim is on real glasses. 0.75 degrees is an assumption.
- Whether the rings, bands, card and hum work outdoors.
- Anything on the glasses. LEAF ran in the preview only, with a stand-in wire and scripted head poses.
- The card at 2.2 cm capitals (D37) has only been seen in the preview.

More in [LIMITS.md](docs/LIMITS.md).

## Run the tests

```bash
cd tools && npm ci && npm test
```

`npm run coverage`, `npm run eval`, `npm run bench` and `npm run typecheck` do the rest.

## Where things are

- `Assets/Scripts/Core/`: the engine. Plain TypeScript, and the same files run in the Lens and in the tests.
- `Assets/Scripts/Lens/`: input and drawing.
- `Assets/Scripts/StandIn/`: the preview yard, and the street poles for the film.
- `Assets/Scripts/Demo/`: the film's director, off unless `play` is set (D59).
- `Assets/Scripts/Tests/`: LEAF scenarios.
- `docs/`: [decisions](docs/DECISIONS.md), [design](docs/DESIGN.md), [limits](docs/LIMITS.md), [performance](docs/PERF.md), [scene setup](docs/SCENE_SETUP.md), [build log](docs/BUILD_LOG.md).

Clearance is a measuring aid. Red means call your utility.
