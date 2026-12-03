import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** A 6 m ladder shrinks the amber mesh within 1 s and a 10 m ladder grows it. */
@component
export class C3Scenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      await w.stand(0, 1000);
      const width = (): number => {
        const m = w.lens.bandMeshes.amber.visual.mesh;
        return m.aabbMax.x - m.aabbMin.x;
      };
      const at8 = width();
      w.lens.commands.setLadder(600);
      await sleep(1000);
      const at6 = width();
      w.lens.commands.setLadder(1000);
      await sleep(1000);
      const at10 = width();
      print("C3 amber width at 6, 8, 10 m: " + [at6, at8, at10].map((v) => v.toFixed(0)).join(", "));
      expect(at6).toBeLessThan(at8);
      expect(at10).toBeGreaterThan(at8);
    } finally {
      w.done();
    }
  }
}
