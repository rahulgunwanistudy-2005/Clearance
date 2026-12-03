# Clearance

A SPECS Lens that measures an overhead power line from where your head points, then shows where a ladder can stand outside the 10 ft rule.

> **Status, 3 Dec 2026.** The engine is built and tested. The Lens code is written but **has not been run in Lens Studio, in LEAF or on the glasses**.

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

## Feel unproven

- How steady a head aim is on real glasses. 0.75 degrees is an assumption.
- Whether the rings, bands, card and hum work outdoors.
- Every LEAF scenario. They are written, and they pass on a small fake of Lens Studio, which is not a LEAF run.

More in [LIMITS.md](docs/LIMITS.md).

## Run the tests

```bash
cd tools && npm ci && npm test
```

`npm run coverage`, `npm run eval`, `npm run bench` and `npm run typecheck` do the rest.

## Where things are

- `Assets/Scripts/Core/`: the engine. Plain TypeScript, and the same files run in the Lens and in the tests.
- `Assets/Scripts/Lens/`: input and drawing.
- `Assets/Scripts/StandIn/`: the preview yard.
- `Assets/Scripts/Tests/`: LEAF scenarios.
- `docs/`: [decisions](docs/DECISIONS.md), [design](docs/DESIGN.md), [limits](docs/LIMITS.md), [performance](docs/PERF.md), [scene setup](docs/SCENE_SETUP.md), [build log](docs/BUILD_LOG.md).

Clearance is a measuring aid. Red means call your utility.
