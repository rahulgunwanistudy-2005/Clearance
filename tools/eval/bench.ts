// Speed and memory of the core in Node. This says nothing about frame time on the glasses.
import { writeFileSync } from "node:fs";
import inspector from "node:inspector";
import { fileURLToPath } from "node:url";
import { makeBands, stripMeshes } from "../../Assets/Scripts/Core/bands";
import { defaultConfig } from "../../Assets/Scripts/Core/constants";
import { ClearanceEngine, Pose } from "../../Assets/Scripts/Core/engine";
import { sleeveMesh } from "../../Assets/Scripts/Core/sleeve";
import { v3 } from "../../Assets/Scripts/Core/vec";
import { EYE, TrueWire, measure, rayTo, sagWire } from "../test/helpers";

const cfg = defaultConfig();
const wire = new TrueWire(v3(-1750, 0, -400), v3(1750, 0, -400), 690, 18000);

interface Row { median: number; p95: number; worst: number }
function time(runs: number, fn: () => void): Row {
  const t: number[] = [];
  for (let i = 0; i < runs; i++) {
    const a = performance.now();
    fn();
    t.push(performance.now() - a);
  }
  t.sort((p, q) => p - q);
  return { median: t[runs >> 1], p95: t[Math.floor(runs * 0.95)], worst: t[runs - 1] };
}

// Timed before anything else has run, so the code is not warmed up yet.
const bands = makeBands();
const coldWire = sagWire(3500, 690, 18000);
const cold = time(1, () => stripMeshes(bands, coldWire, 800, 403, cfg.stations));

const eng = new ClearanceEngine(0, cfg);
measure(eng, wire, [0.1, 0.3, 0.5, 0.7, 0.9]);
const f = eng.frame;

let L = 600;
const rebuild = time(1000, () => {
  L = L === 600 ? 800 : L === 800 ? 1000 : 600;
  stripMeshes(bands, f.wire, L, f.sleeveR, cfg.stations);
});
const sleeve = time(200, () => void sleeveMesh(f.wire, f.sleeveR));
// The fifth sighting runs the fit, the Monte Carlo and the band rebuild.
const fifth = time(200, () => {
  eng.undo();
  const t = wire.at(wire.S * 0.9);
  eng.pinch(rayTo(v3(t.x, EYE, t.z + 600), t));
});

const pose: Pose = { pos: v3(0, EYE, 0), rot: { x: 0, y: 0, z: 0, w: 1 } };
const step = time(100000, () => void eng.step(pose, 1 / 60));

/** Bytes allocated per step, sampled by V8's heap profiler. Counts garbage already collected. */
function bytesPerStep(frames: number, carry: boolean): number {
  eng.setCarry(carry);
  for (let i = 0; i < 200000; i++) eng.step(pose, 1 / 60);
  const session = new inspector.Session();
  session.connect();
  let bytes = 0;
  session.post("HeapProfiler.startSampling", {
    samplingInterval: 64, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
  } as inspector.HeapProfiler.StartSamplingParameterType);
  for (let i = 0; i < frames; i++) {
    pose.pos.x = (i % 7) * 0.001;
    eng.step(pose, 1 / 60);
  }
  session.post("HeapProfiler.stopSampling", (_e, r) => {
    const add = (n: inspector.HeapProfiler.SamplingHeapProfileNode): void => {
      if (n.callFrame.url.includes("/Core/")) bytes += n.selfSize;
      n.children.forEach(add);
    };
    add(r.profile.head);
  });
  session.disconnect();
  return bytes / frames;
}
pose.pos.z = 100;
const still = bytesPerStep(100000, false);
const carrying = bytesPerStep(100000, true);

const ms = (r: Row): string => `${r.median.toFixed(3)} | ${r.p95.toFixed(3)} | ${r.worst.toFixed(2)}`;
const md = `# Performance

Numbers from \`npm run bench\` in \`tools/\`, Node ${process.version}, ${process.platform} ${process.arch}. All times in milliseconds.

**Frame time on the glasses has not been measured.** Lens Studio preview numbers are further down, from the PERF scenario.

## Node

| Work | When it runs | Median | 95th percentile | Worst | Budget |
|---|---|---|---|---|---|
| Engine step | every frame | ${ms(step)} | none set |
| Band rebuild (after the first) | ladder or wire changes | ${ms(rebuild)} | 2 |
| Band rebuild, first ever (one run) | once | ${ms(cold)} | 2 |
| Fifth sighting: fit, Monte Carlo and bands | once per sighting | ${ms(fifth)} | 50 |
| Sleeve mesh data, every ring at once (tests only, D55) | once per measurement | ${ms(sleeve)} | none set |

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

Lens Studio's engine ran this code 30 to 140 times slower than Node on the same machine (band rebuild about 35 times, engine step about 135 times). Whole-frame times use \`Date.now()\`, so they count whole milliseconds, and the worst cases vary from run to run on a busy build machine. Before D56 the frame after a ladder press took 18 to 73 ms at worst, and once 100 ms. D56 stopped each rebuild making new arrays; that frame now peaks at 6 to 21 ms. The press itself still takes 30 to 54 ms about one time in sixteen. The work is the same each time, so these are pauses inside the engine, most likely garbage collection; app code cannot stop them. The engine also slows down as a run goes on: the same rebuild took 3.6 to 3.8 ms after 300 idle frames, while a plain integer loop kept the same speed (D56). Runs U4 to U6 ran with the Mac on battery, Low Power Mode on and a load average of 28: two of them failed, at a fifth sighting of 50.9 ms and a rebuild of 3.18 ms, and one press took 395 ms. Run W, three more runs with Low Power Mode off but still on battery, passed all three with less room: rebuild 1.91 to 1.99 ms, fifth sighting 41.0 to 49.2 ms. In one of them a frame after a press took 102 ms, 84 of it in the head views, which redraw the card text after a press. The fifth sighting runs inside one frame: at about 45 ms it will drop two or three frames at 60 Hz when it happens.

## Memory per frame

Bytes allocated inside \`Core/\` per engine step, sampled by Node's heap profiler over 100,000 steps:

- Ready, card showing: ${still.toFixed(0)} bytes
- Carrying the ladder: ${carrying.toFixed(0)} bytes

The code makes no objects or arrays per frame. What is left is JavaScript storing a few decimal numbers on the heap. Before \`segPolyline\` was rewritten on 2026-12-03 the same test gave about 4,900 bytes per step. Other JavaScript engines, including the one in Lens Studio, may behave differently.

The views do allocate each frame: Lens Studio's transforms take new vectors. The zero-allocation rule covers \`Core/\` only.

## Not done

- No frame trace on the glasses. Their CPU is not the build machine's.
- Variable Rate Shading was not tried. It is first in the cut order.
`;
writeFileSync(fileURLToPath(new URL("../../docs/PERF.md", import.meta.url)), md);
console.log(md);
