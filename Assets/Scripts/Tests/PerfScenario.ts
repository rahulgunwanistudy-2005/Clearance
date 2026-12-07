import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { bandWidths, makeBands, stripMeshes } from "../Core/bands";
import { defaultConfig } from "../Core/constants";
import { Pose } from "../Core/engine";
import { RING_INDICES, RING_VERTS, ringCount, ringIndices, ringVerts } from "../Core/sleeve";
import { v3 } from "../Core/vec";
import { Walk } from "./Walk";

/**
 * Average milliseconds per call. Date.now() counts whole ms, so calls are timed in batches of
 * about 40 ms, one batch per frame: Lens Studio stops a script that runs too long in one frame.
 * Runs at least minCalls calls and 400 ms in all.
 */
async function avg(minCalls: number, fn: () => void): Promise<number> {
  let calls = 0;
  let total = 0;
  while (calls < minCalls || total < 400) {
    const a = Date.now();
    do {
      fn();
      calls++;
    } while (Date.now() - a < 40);
    total += Date.now() - a;
    await nextFrame();
  }
  return total / calls;
}

let sink = 0;

/**
 * Nanoseconds per turn of a plain integer loop that makes no garbage. It shows how fast the
 * engine is running right now: on the build machine it varied by up to 1.7 times between
 * measurements (D56), so the other numbers are read next to it.
 */
async function reference(): Promise<number> {
  const ms = await avg(20, () => {
    let x = 0;
    for (let i = 0; i < 10000; i++) x = (x + 3) | 0;
    sink += x;
  });
  return ms * 100;
}

/** Mean, worst and count over 10 ms of a list of whole-ms timings. */
function stats(ms: number[]): string {
  let sum = 0;
  let worst = 0;
  let long = 0;
  for (const m of ms) {
    sum += m;
    if (m > worst) worst = m;
    if (m > 10) long++;
  }
  return "mean " + (sum / ms.length).toFixed(1) + ", worst " + worst + ", over 10 ms " + long + " of " + ms.length;
}

/**
 * Times the core inside Lens Studio's JavaScript engine, against the targets in ENGINE_SPEC:
 * band rebuild under 2 ms, uncertainty for 5 sightings under 50 ms. This is the preview on the
 * build machine, not the glasses. Also reports what a wearer would feel as a hitch: the time
 * of each ladder press and of the frames after it, and of ordinary frames (D56).
 */
@component
export class PerfScenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      const e = w.lens.commands;
      const f = w.frame;
      const cfg = defaultConfig();
      const refStart = await reference();

      // The fifth sighting runs the fit, the Monte Carlo and the band rebuild. Undo it and
      // pinch it again from the same pose.
      const x = 0.8 * w.truth.halfSpan;
      await w.look(x, 600, w.truth.point(x));
      const fifth = await avg(20, () => {
        e.undo();
        w.lens.pinchNow();
      });
      expect(w.frame.phase).toBe("ready");

      // Ladder presses. A press runs setLadder (the core rebuild) inside the frame it lands in;
      // the next frame rebuilds the band meshes in the views.
      const ladders = [600, 800, 1000];
      const press: number[] = [];
      const after: number[] = [];
      let worstParts = "";
      let worstAfter = -1;
      for (let i = 0; i < 90; i++) {
        await nextFrame();
        w.lens.resetPeakMs();
        const c0 = Date.now();
        e.setLadder(ladders[i % 3]);
        press.push(Date.now() - c0);
        for (let k = 0; k < 3; k++) await nextFrame();
        after.push(w.lens.peakUpdateMs);
        if (w.lens.peakUpdateMs > worstAfter) {
          worstAfter = w.lens.peakUpdateMs;
          worstParts = w.lens.peakParts.join("/");
        }
      }
      const ready: number[] = [];
      for (let i = 0; i < 5; i++) {
        e.undo();
        for (let k = 0; k < 3; k++) await nextFrame();
        w.lens.resetPeakMs();
        w.lens.pinchNow();
        for (let k = 0; k < 3; k++) await nextFrame();
        ready.push(w.lens.peakUpdateMs);
      }
      e.setLadder(800);

      const bands = makeBands();
      let L = 600;
      const rebuildFn = (): void => {
        L = L === 600 ? 800 : L === 800 ? 1000 : 600;
        stripMeshes(bands, f.wire, L, f.sleeveR, cfg.stations);
      };
      const rebuild = await avg(300, rebuildFn);
      const widths = await avg(300, () => {
        L = L === 600 ? 800 : L === 800 ? 1000 : 600;
        bandWidths(bands, f.wire, L, f.sleeveR, cfg.stations);
      });
      // The sleeve draws in a few rings per frame (WorldView.drawIn); time one ring.
      const rings = ringCount(f.wire);
      const ringPos = new Array<number>(RING_VERTS * 3);
      const ringIdx = new Array<number>(RING_INDICES);
      let k = 0;
      const ring = await avg(2000, () => {
        ringVerts(ringPos, 0, f.wire, f.sleeveR, k, rings);
        ringIndices(ringIdx, 0, 0);
        k = (k + 1) % rings;
      });
      const pose: Pose = { pos: v3(0, w.floor + 160, w.line + 1000), rot: { x: 0, y: 0, z: 0, w: 1 } };
      const step = await avg(20000, () => void e.step(pose, 1 / 60));
      const refMid = await reference();

      // Ordinary frames, nothing rebuilt; then the rebuild and the reference again.
      const idle: number[] = [];
      for (let i = 0; i < 300; i++) {
        w.lens.resetPeakMs();
        await nextFrame();
        idle.push(w.lens.peakUpdateMs);
      }
      const refLate = await reference();
      const rebuildLate = await avg(300, rebuildFn);

      print(
        "PERF ms per call: step " + step.toFixed(4) + ", band rebuild " + rebuild.toFixed(3) + " (widths " + widths.toFixed(3) + ")" +
          ", sleeve ring " + ring.toFixed(4) + ", fifth sighting " + fifth.toFixed(2) +
          "; reference loop ns " + refStart.toFixed(1) + ", " + refMid.toFixed(1) + ", later " + refLate.toFixed(1) +
          "; band rebuild later " + rebuildLate.toFixed(3)
      );
      print(
        "PERF frames, whole ms: ladder press " + stats(press) + "; frame after it " + stats(after) +
          " (worst step/world/head/rest " + worstParts + "); after the fifth sighting " + stats(ready) +
          "; ordinary " + stats(idle) + (sink > 0 ? "" : ".")
      );
      expect(rebuild).toBeLessThan(2);
      expect(fifth).toBeLessThan(50);
    } finally {
      w.done();
    }
  }
}
