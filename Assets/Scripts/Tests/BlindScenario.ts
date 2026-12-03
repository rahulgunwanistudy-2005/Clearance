import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** Raising the real wire 100 cm must not move the sleeve until it is measured again. */
@component
export class BlindScenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      const low = w.fitLow;
      const version = w.frame.wireVersion;
      const bottom = w.sleeveBottom;
      w.truth.raise(100);
      await sleep(500);
      expect(w.fitLow).toBe(low);
      expect(w.frame.wireVersion).toBe(version);
      expect(w.sleeveBottom).toBe(bottom);
      await w.reset();
      await w.measure();
      const moved = w.fitLow - low;
      expect(w.sleeveBottom - bottom).toBeGreaterThan(0);
      print("BLIND sleeve moved after measuring again, cm: " + moved.toFixed(1));
      expect(moved).toBeGreaterThan(80);
      expect(moved).toBeLessThan(120);
    } finally {
      w.truth.raise(690 - w.truth.low);
      w.done();
    }
  }
}
