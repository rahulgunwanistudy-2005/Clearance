import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Walk } from "./Walk";

/** Two pole pinches and three sightings put the sleeve's lowest point within 20 cm of the real wire. */
@component
export class C1Scenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      const error = Math.abs(w.fitLow - w.truth.low);
      print("C1 lowest point error cm: " + error.toFixed(2) + ", sigma " + w.frame.sigma.toFixed(1));
      expect(error).toBeLessThan(20);
      expect(w.lens.sleeveObject.enabled).toBeTruthy();
    } finally {
      w.done();
    }
  }
}
