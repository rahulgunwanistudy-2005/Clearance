# Clearance engine spec (source of truth)

All core units are **centimetres** with Lens Studio world axes (Y up, right-handed; a camera with identity rotation looks down -Z). The core lives in `Assets/Scripts/Core/`. It is plain TypeScript with **no Lens Studio imports**, runs unchanged in the Lens and in Node (vitest), and allocates nothing per frame on the hot path.

## 0. The blind-engine contract

The engine's only inputs are:

- `floorY`: the floor height.
- Rays `{o, d}` from the wearer's head at the moment of a pinch.
- Optionally, a ground point from World Query (on device) in place of the floor-plane hit.
- The current head pose each frame.
- User choices: ladder length, carry on/off, undo, tip.

It never receives stand-in geometry. `StandInWire.ts` (scene visuals only) is the one file allowed to know the true wire, and nothing in `Core/` or the controller may import it. Two tests enforce this:

- **Node:** a static check fails if any `Core/` file imports outside `Core/`.
- **LEAF:** after a successful measurement, raise the stand-in wire by 100 cm. The sleeve must not move. Re-measure, and it must follow.

## 1. Constants (all overridable, defaults marked)

| Name | Default | Note |
|---|---|---|
| `RULE_CM` | 304.8 | 10 ft, OSHA minimum for unqualified persons near lines up to 50 kV |
| `K_SIGMA` | 2 | sleeve = RULE + K*sigma + SAG_ALLOW |
| `SAG_ALLOW_CM` | 30 (default) | covers heat and load sag after measuring |
| `AIM_SIGMA_DEG` | 0.75 (default) | assumed head-aim noise per sighting; **feel unproven** |
| `MIN_BASELINE_CM` | 300 | poles closer than this are rejected |
| `MIN_GRAZE_DEG` | 15 | sighting ray vs span plane; below this: "Step to the side of the line" |
| `BASE_MIN_DOWN_DEG` | 5 | a pole-base pinch must look at least 5 degrees below horizontal |
| `WIRE_Y_RANGE` | 250..4000 cm above floor | sightings outside are rejected |
| `STATIONS` | 33 | along the span for bands and sigma |
| `POLY_SAMPLES` | 64 | wire polyline used for distance queries |
| `MC_SAMPLES` | 300, fixed seed | Monte Carlo for sigma |
| `LADDERS_CM` | 600, 800, 1000 (default 800) | |
| `CARRY_FWD_CM` | 30 | ladder foot point ahead of the head's floor point in carry mode |

## 2. Measurement

**Pole base** (a pinch while looking down at a pole foot):
- Ray-floor hit: `t = (floorY - o.y) / d.y`. Require `d.y <= -sin(5 deg)` and `t <= 6000`.
- On device, prefer the World Query hit if the Lens layer provides one.

**Span frame** from bases A and B (both at `floorY`):
- `S = |B - A|_xz` (must be at least 300).
- `u = normalize((B - A) with y = 0)`; `n = (-u.z, 0, u.x)`.
- For any point p: `s(p) = (p - A).u` and `lat(p) = (p - A).n`.

**Wire sighting** (ray meets the vertical span plane):
- `t = -((o - A).n) / (d.n)`. Require `|d.n| >= sin(15 deg)` and `t > 0`.
- Hit q: `s = (q - A).u`, `y = q.y - floorY`.
- Require `250 <= y <= 4000` and `-0.25 S <= s <= 1.25 S`.
- Store `(s, y)`.

**Fit** (states: 0 to 2 sightings is `measuring`; 3 or more is `ready`):
- Model: catenary `y(s) = c + a (cosh((s - s0)/a) - 1)`, with `a > 0`.
- Initialise from a least-squares parabola `y = al s^2 + be s + ga`: `s0 = -be/(2al)`, `c = ga - be^2/(4al)`, `a = 1/(2al)`. If `al < 1e-7`, the wire is near-straight: clamp `a` to `1e6`.
- Refine with Levenberg-Marquardt on `(a, s0, c)`: max 50 iterations, analytic Jacobian, stop when the step is under `1e-6` relative.
- If the residual RMS is over 30 cm, the card says "One sighting looks off. Undo it."
- Wire curve: `W(s) = (A.x + u.x s, floorY + y(s), A.z + u.z s)` for s in [0, S].

**Uncertainty** (runs once on `ready`; budget under 50 ms in Node for 5 sightings):
- Monte Carlo, `MC_SAMPLES` runs with a seeded PRNG (mulberry32 plus Box-Muller).
- Perturb every stored ray direction by a Gaussian angle `AIM_SIGMA_DEG` on two perpendicular axes, then redo the bases, frame, hits and fit.
- At each of `STATIONS` stations, take the std of W(s) (3D).
- `sigma = max over stations`. Sleeve radius `R = RULE_CM + K_SIGMA * sigma + SAG_ALLOW_CM`.

## 3. Clearance classification (for ladder length L, sleeve radius R)

For a floor point g:

- **Upright:** the vertical segment `g -> g + (0, L, 0)`. `dUp` = minimum segment-to-polyline distance (exact segment-segment). **RED if `dUp < R`.**
- **Tip:** a ladder pivoting at its foot sweeps the upper half-ball of radius L. `dTip = min |g - W(s)|`. **AMBER if `dTip < L + R`** (and not red).
- **GREEN** otherwise.
- Margins: `mUp = dUp - R`, `mTip = dTip - (L + R)`.
- **Move hint** (red or amber): the lateral distance along `+/-n` (whichever is shorter and stays outside the house footprint, if the Lens knows it) to the next band out, by bisection to 1 cm.
- **Outside the span** (`s < 0` or `s > S`): classify against this span only, and label the zone "not measured beyond the poles". Bands fade out there.

## 4. Band geometry (render, also the parity oracle)

- For each station `s_k`, bisect the half-widths `wRed_k` and `wAmber_k` (the bands are symmetric about the span plane, because the wire lies in it).
- Build two strip meshes (MeshBuilder) from `+/- w` at the stations.
- Rebuild only when L, the measurement or R changes. Target: under 2 ms.
- **Parity test:** at 10,000 random floor points more than 5 cm from any boundary, `classify(g)` must match point-in-strip for at least 99.9% of points.

## 5. Tip replay (analytic, deterministic)

- Azimuth: horizontal direction from g toward the nearest wire point.
- A rigid uniform rod pivoting at its base: `theta'' = (3 g / (2 L)) sin(theta)`, with g = 981 cm/s^2. Start `theta0 = 0.05 rad` from vertical. Integrate with RK4 at dt = 1/240 s.
- Contact is the first theta where `dist(rod segment, wire polyline) < R`. Return `{tContact, theta, sparkPoint = nearest wire point}`, or null if the rod reaches the ground first.
- The Lens animates the ghost ladder with this exact theta(t). Physics-engine bodies are cosmetic only.

## 6. Carry mode audio

- Foot point `g = headFloorPoint + CARRY_FWD_CM * flatForward`.
- `gain = clamp(1 - mUp / 400, 0, 1)^2`. In amber, raise it to at least 0.15. In green with `mTip > 200`, the gain is 0.
- `pitch = 1 + 0.5 * gain`.
- The audio source sits at the sleeve point nearest the upright ladder's tip.
- The gain must be monotonic along any straight walk toward the wire (property test).

## 7. Test vectors (straight wire, sigma = 0, SAG_ALLOW = 0, R = 304.8)

**Band half-widths for a flat wire at h = 700 cm:**

| L (cm) | red < | amber < |
|---|---|---|
| 600 | 287.9 | 573.3 |
| 800 | 304.8 | 854.7 |
| 1000 | 304.8 | 1101.1 |

**Documented incident geometries.** The foot offset assumes the 4:1 rule (75.5 degrees from horizontal); that assumption is stated in the test:

| Case | h | wall-to-wire | L | foot-to-wire x | Expected |
|---|---|---|---|---|---|
| MI FACE Case 26 (2003), 4800 V | 690.9 | 162.6 | 975.4 | 82 | RED (dUp 82) |
| Maine FACE 0203 (2003) | 807.7 | 457.2 | 830.6 | 249 | RED (dUp 249) |
| NIOSH 2007-155 Case Study 2, 24 kV | 640.1 | 487.7 | 792.5 | 289 | RED (dUp 289) |
| OSHA ladder/power line video, townhouse | 762.0 | 609.6 | 975.4 | 366 | AMBER (tip margin -435). The victim died when the ladder tipped |

**Accuracy eval** (`tools/eval/accuracy.ts`): simulate a stand-in-like span (S = 3500, lowest point 690, a = 1800). Bases are pinched from about 6 m away, and 3 to 5 sightings are taken from 4 to 8 m to the side. Use aim noise 0.25, 0.5, 0.75, 1.0 and 1.5 degrees, 2,000 trials each. Report the median and p95 error of the lowest point and the coverage of the sleeve (the fraction of trials where the true wire lies inside `RULE + K sigma` of the fitted one). Write `docs/figures/accuracy.json` and a PNG. These numbers go in the README as "logic proven".

## 8. Module layout

```
Assets/Scripts/Core/
  vec.ts          Vec3 ops, no classes on the hot path
  rng.ts          mulberry32, gaussian
  rays.ts         rayFloor, rayPlane, perturbRay
  span.ts         SpanFrame (A, u, n, S), toSpan / fromSpan
  catenary.ts     parabolaInit, fitCatenary (LM), evalCatenary, lowestPoint
  geometry.ts     segSegDist, pointPolylineDist, segPolylineDist
  measure.ts      MeasurementSession state machine, validation messages
  uncertainty.ts  monteCarloSigma
  clearance.ts    classify, margins, moveHint
  bands.ts        stationWidths, stripMeshes (pure arrays)
  tip.ts          rodFall RK4, firstContact
  audio.ts        humGain, humPitch
  engine.ts       ClearanceEngine.step(pose, dt) -> Frame; pinch(ray); setLadder; setCarry; undo; tip()
  units.ts        "3.0 m (10 ft)" formatting
```

`Frame` is a single preallocated object, mutated in place. It carries:
`{phase, prompt, markers, wire, sleeveR, sigma, bandsVersion, here: {band, mUp, mTip, moveCm}, hum: {gain, pitch, pos}, tip, offscreenArrow}`.
