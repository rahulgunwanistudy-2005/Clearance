import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** A tip from amber sparks within 3 s. A tip from green lands with no sparks. */
@component
export class C5Scenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      await w.stand(0, 550);
      expect(w.frame.here.band).toBe("AMBER");
      const amber = await this.drop(w);
      print("C5 amber sparks after " + amber.toFixed(2) + " s");
      expect(amber > 0 && amber < 3).toBeTruthy();
      await w.stand(0, 1500);
      expect(w.frame.here.band).toBe("GREEN");
      const green = await this.drop(w);
      print("C5 green sparks: " + (green < 0 ? "none" : "yes"));
      expect(green).toBe(-1);
    } finally {
      w.done();
    }
  }

  /** Seconds until sparks show and stay up for half a second, or -1 if they never do. */
  private async drop(w: Walk): Promise<number> {
    w.lens.commands.tip();
    const start = getTime();
    let first = -1;
    let seen = -1;
    while (w.frame.tip.active && getTime() - start < 8) {
      await nextFrame();
      if (!w.lens.sparksVisible) first = -1;
      else if (first < 0) first = getTime();
      if (seen < 0 && first >= 0 && getTime() - first >= 0.5) seen = first - start;
    }
    return seen;
  }
}
