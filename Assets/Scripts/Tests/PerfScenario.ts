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

/**
 * Times the core inside Lens Studio's JavaScript engine, against the targets in ENGINE_SPEC:
 * band rebuild under 2 ms, uncertainty for 5 sightings under 50 ms. This is the preview on the
 * build machine, not the glasses.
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

      // The fifth sighting runs the fit, the Monte Carlo and the band rebuild. Undo it and
      // pinch it again from the same pose.
      const x = 0.8 * w.truth.halfSpan;
      await w.look(x, 600, w.truth.point(x));
      const fifth = await avg(20, () => {
        e.undo();
        w.lens.pinchNow();
      });
      expect(w.frame.phase).toBe("ready");

      // Whole frames, views included: the frame after a ladder change rebuilds the band meshes,
      // and the frame after the fifth sighting also fits the wire and starts the sleeve.
      const ladders = [600, 800, 1000];
      let ladderMs = 0;
      let ladderWorst = 0;
      for (let i = 0; i < 30; i++) {
        await nextFrame();
        w.lens.resetPeakMs();
        e.setLadder(ladders[i % 3]);
        for (let k = 0; k < 3; k++) await nextFrame();
        ladderMs += w.lens.peakUpdateMs;
        ladderWorst = Math.max(ladderWorst, w.lens.peakUpdateMs);
      }
      ladderMs /= 30;
      let readyMs = 0;
      let readyWorst = 0;
      for (let i = 0; i < 5; i++) {
        e.undo();
        for (let k = 0; k < 3; k++) await nextFrame();
        w.lens.resetPeakMs();
        w.lens.pinchNow();
        for (let k = 0; k < 3; k++) await nextFrame();
        readyMs += w.lens.peakUpdateMs;
        readyWorst = Math.max(readyWorst, w.lens.peakUpdateMs);
      }
      readyMs /= 5;
      e.setLadder(800);

      const bands = makeBands();
      let L = 600;
      const rebuild = await avg(300, () => {
        L = L === 600 ? 800 : L === 800 ? 1000 : 600;
        stripMeshes(bands, f.wire, L, f.sleeveR, cfg.stations);
      });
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

      print(
        "PERF ms per call: step " + step.toFixed(4) + ", band rebuild " + rebuild.toFixed(3) + " (widths " + widths.toFixed(3) + ")" +
          ", sleeve ring " + ring.toFixed(4) + ", fifth sighting " + fifth.toFixed(2) +
          "; whole frame after a ladder change " + ladderMs.toFixed(1) + " (worst " + ladderWorst +
          "), after the fifth sighting " + readyMs.toFixed(1) + " (worst " + readyWorst + ")"
      );
      expect(rebuild).toBeLessThan(2);
      expect(fifth).toBeLessThan(50);
    } finally {
      w.done();
    }
  }
}
