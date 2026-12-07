# Performance

Numbers from `npm run bench` in `tools/`, Node v24.19.0, darwin arm64. All times in milliseconds.

**Frame time on the glasses has not been measured.** Lens Studio preview numbers are further down, from the PERF scenario.

## Node

| Work | When it runs | Median | 95th percentile | Worst | Budget |
|---|---|---|---|---|---|
| Engine step | every frame | 0.001 | 0.007 | 1.71 | none set |
| Band rebuild (after the first) | ladder or wire changes | 0.068 | 0.236 | 1.39 | 2 |
| Band rebuild, first ever (one run) | once | 1.557 | 1.557 | 1.56 | 2 |
| Fifth sighting: fit, Monte Carlo and bands | once per sighting | 2.685 | 4.886 | 10.68 | 50 |
| Sleeve mesh data, every ring at once (tests only, D55) | once per measurement | 0.441 | 1.081 | 2.28 | none set |

The first band rebuild in a fresh process is slower because the code has not been compiled yet. Over six runs on 7 Dec 2026, after D54, it took 1.3 to 4.0 ms, so it can still pass the 2 ms budget (D29). In the Lens it runs inside the fifth sighting, which has the 50 ms budget.

## Lens Studio preview

The PERF LEAF scenario times the same work inside Lens Studio 5.25.1's JavaScript engine (SPECS 27 preview, Apple silicon build machine), runs U1 to U3 on 7 Dec 2026 ([docs/leaf](leaf/2026-12-07-preview-runs.txt)). It averages many calls per frame, so the first four rows are means. The frame rows count each frame on its own. The scenario fails if the band rebuild is 2 ms or more or the fifth sighting is 50 ms or more.

| Work | 3 runs | Budget |
|---|---|---|
| Engine step | 0.136 to 0.153 | none set |
| Band rebuild | 1.62 to 1.75 (widths 0.86 to 0.90) | 2 |
| One sleeve ring (the sleeve draws in a few per frame) | 0.057 to 0.079 | none set |
| Fifth sighting: fit, Monte Carlo and bands | 44.4 to 45.6 | 50 |
| Ladder press: the core rebuild, inside the frame it lands in | mean 3.7 to 4.0, worst 32 to 54, over 10 ms 5 or 6 of 90 | none set |
| The frame after a ladder press, views rebuild the band meshes | mean 3.2 to 3.8, worst 6 to 21, over 10 ms 0 to 2 of 90 | none set |
| Whole frame after the fifth sighting, views included | mean 11.4 to 16.4, worst 15 to 37 | none set |
| Ordinary frame, nothing rebuilt | mean 0.2 to 0.4, worst 1 to 12, over 10 ms 0 or 1 of 300 | none set |

Lens Studio's engine ran this code 30 to 140 times slower than Node on the same machine (band rebuild about 35 times, engine step about 135 times). Whole-frame times use `Date.now()`, so they count whole milliseconds, and the worst cases vary from run to run on a busy build machine. Before D56 the frame after a ladder press took 18 to 73 ms at worst, and once 100 ms. D56 stopped each rebuild making new arrays; that frame now peaks at 6 to 21 ms. The press itself still takes 30 to 54 ms about one time in sixteen. The work is the same each time, so these are pauses inside the engine, most likely garbage collection; app code cannot stop them. The engine also slows down as a run goes on: the same rebuild took 3.6 to 3.8 ms after 300 idle frames, while a plain integer loop kept the same speed (D56). Runs U4 to U6 ran with the Mac on battery, Low Power Mode on and a load average of 28: two of them failed, at a fifth sighting of 50.9 ms and a rebuild of 3.18 ms, and one press took 395 ms. Run W, three more runs with Low Power Mode off but still on battery, passed all three with less room: rebuild 1.91 to 1.99 ms, fifth sighting 41.0 to 49.2 ms. In one of them a frame after a press took 102 ms, 84 of it in the head views, which redraw the card text after a press. The fifth sighting runs inside one frame: at about 45 ms it will drop two or three frames at 60 Hz when it happens.

## Memory per frame

Bytes allocated inside `Core/` per engine step, sampled by Node's heap profiler over 100,000 steps:

- Ready, card showing: 6 bytes
- Carrying the ladder: 175 bytes

The code makes no objects or arrays per frame. What is left is JavaScript storing a few decimal numbers on the heap. Before `segPolyline` was rewritten on 2026-12-03 the same test gave about 4,900 bytes per step. Other JavaScript engines, including the one in Lens Studio, may behave differently.

The views do allocate each frame: Lens Studio's transforms take new vectors. The zero-allocation rule covers `Core/` only.

## Not done

- No frame trace on the glasses. Their CPU is not the build machine's.
- Variable Rate Shading was not tried. It is first in the cut order.
