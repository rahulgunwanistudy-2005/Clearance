import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** MI FACE Case 26 (2003): wire 690.9 cm up, foot 82 cm from the line by the 4:1 rule. Must be red. */
@component
export class FaceScenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      w.truth.raise(690.9 - w.truth.low);
      await w.reset();
      await w.measure();
      // 10 m is the nearest ladder offered to the 975.4 cm in the report.
      w.lens.commands.setLadder(1000);
      await w.stand(0, 82);
      await nextFrame();
      print("FACE: " + w.frame.here.band + ", upright margin " + w.frame.here.mUp.toFixed(1) + " cm");
      expect(w.frame.here.band).toBe("RED");
    } finally {
      w.truth.raise(690 - w.truth.low);
      w.done();
    }
  }
}
