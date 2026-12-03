# Performance

Numbers from `npm run bench` in `tools/`, Node v24.19.0, darwin arm64. All times in milliseconds.

**Frame time in Lens Studio and on the glasses has not been measured.** Lens Studio was not installed on the build machine.

| Work | When it runs | Median | 95th percentile | Worst | Budget |
|---|---|---|---|---|---|
| Engine step | every frame | 0.001 | 0.001 | 0.60 | none set |
| Band rebuild (after the first) | ladder or wire changes | 0.447 | 0.538 | 1.03 | 2 |
| Band rebuild, first ever (one run) | once | 3.520 | 3.520 | 3.52 | 2 |
| Fifth sighting: fit, Monte Carlo and bands | once per sighting | 2.147 | 2.652 | 5.35 | 50 |
| Sleeve mesh data | once per measurement | 0.686 | 1.181 | 1.79 | none set |

## Memory per frame

Bytes allocated inside `Core/` per engine step, sampled by Node's heap profiler over 100,000 steps:

- Ready, card showing: 6 bytes
- Carrying the ladder: 174 bytes

The code makes no objects or arrays per frame. What is left is JavaScript storing a few decimal numbers on the heap. Before `segPolyline` was rewritten on 2026-12-03 the same test gave about 4,900 bytes per step. Other JavaScript engines, including the one in Lens Studio, may behave differently.

The views do allocate each frame: Lens Studio's transforms take new vectors. The zero-allocation rule covers `Core/` only.

## Not done

- No trace in Lens Studio or on the glasses.
- Variable Rate Shading was not tried. It is first in the cut order.
