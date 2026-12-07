import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { Walk } from "./Walk";

/** Pressing the ladder button changes the ladder and does not count as a measuring pinch. */
@component
export class CardScenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    try {
      await w.reset();
      await w.measure();
      await w.stand(0, 1000);
      const pinches = w.lens.pinchCount;
      const button = findInteractableByName("CardButton0");
      expect(button).toBeTruthy();
      if (!button) throw new Error("CardButton0 not found");
      await new DefaultLeafInteractor().trigger(button);
      await nextFrame();
      print("CARD ladder after press, cm: " + w.frame.ladderCm);
      expect(w.frame.ladderCm).toBe(1000);
      expect(w.lens.pinchCount).toBe(pinches);
    } finally {
      w.done();
    }
  }
}
