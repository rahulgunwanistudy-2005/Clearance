import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Walk } from "./Walk";

/** With an 8 m ladder, 1 m from the line is red with a move hint, and 10 m away is green. */
@component
export class C2Scenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      await w.stand(0, 100);
      print("C2 at 1 m: " + w.frame.here.band + ", move " + w.frame.here.moveCm.toFixed(0) + " cm");
      expect(w.frame.here.band).toBe("RED");
      expect(w.frame.here.moveCm).toBeGreaterThan(0);
      expect(w.lens.cardText.indexOf("Call your utility.") > 0).toBeTruthy();
      await w.stand(0, 1000);
      print("C2 at 10 m: " + w.frame.here.band + ", tip margin " + w.frame.here.mTip.toFixed(1) + " cm");
      expect(w.frame.here.band).toBe("GREEN");
    } finally {
      w.done();
    }
  }
}
