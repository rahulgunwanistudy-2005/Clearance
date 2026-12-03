import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** Carrying the ladder from green to red, the hum only rises and peaks in red. */
@component
export class C4Scenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      await w.stand(0, 1500);
      w.lens.commands.setCarry(true);
      await nextFrame();
      const first = w.lens.hum.gain;
      let last = first;
      let peak = first;
      let peakBand = "";
      for (let out = 1500; out >= 50; out -= 5) {
        await w.stand(0, out);
        const g = w.lens.hum.gain;
        expect(g >= last - 1e-6).toBeTruthy();
        if (g >= peak) {
          peak = g;
          peakBand = w.frame.here.band;
        }
        last = g;
      }
      print("C4 hum gain from " + first.toFixed(3) + " to " + peak.toFixed(3) + ", peak in " + peakBand);
      expect(first).toBe(0);
      expect(peak).toBeGreaterThan(0.5);
      expect(peakBand).toBe("RED");
    } finally {
      w.done();
    }
  }
}
