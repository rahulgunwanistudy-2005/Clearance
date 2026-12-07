import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { AMBER, GREEN, RED } from "../Lens/Tokens";
import { Walk } from "./Walk";

/** Colours read back from the scene may lose a little precision. */
const TOL = 0.01;

function need(name: string): SceneObject {
  const o = findSceneObjectByName(name);
  if (!o) throw new Error("Scene object not found: " + name);
  return o;
}

function show(c: vec4): string {
  return "(" + c.x.toFixed(3) + ", " + c.y.toFixed(3) + ", " + c.z.toFixed(3) + ", " + c.w.toFixed(3) + ")";
}

function same(a: vec4, b: vec4): boolean {
  return Math.abs(a.x - b.x) < TOL && Math.abs(a.y - b.y) < TOL && Math.abs(a.z - b.z) < TOL && Math.abs(a.w - b.w) < TOL;
}

/**
 * Done criterion 5: the card shows red, amber or clear, matching the ground ring.
 * At a red, an amber and a green spot, reads the card's status word colour (CardStatus text)
 * and the here-ring's colour (HereRing material) from the live scene, and checks both equal
 * each other and the token for the engine's band.
 */
@component
export class CardRingScenario extends Scenario {
  async run(): Promise<void> {
    const w = new Walk();
    const statusText = need("CardStatus").getComponent("Component.Text") as Text;
    const ring = need("HereRing").getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const spots: { z: number; band: string; token: vec4 }[] = [
      { z: 100, band: "RED", token: RED },
      { z: 700, band: "AMBER", token: AMBER },
      { z: 1200, band: "GREEN", token: GREEN },
    ];
    try {
      await w.reset();
      await w.measure();
      for (const s of spots) {
        await w.stand(0, s.z);
        // Lets the card and the ring render the new frame.
        await sleep(300);
        const band = w.frame.here.band;
        const word = statusText.text;
        const cardColor = statusText.textFill.color;
        const ringColor = ring.mainMaterial.mainPass.baseColor;
        print(
          "CARDRING at " + (s.z / 100).toFixed(1) + " m: band " + band + ", card \"" + word + "\" " + show(cardColor) +
            ", ring " + show(ringColor) + ", " + s.band.toLowerCase() + " token " + show(s.token),
        );
        expect(band).toBe(s.band);
        expect(same(cardColor, ringColor)).toBeTruthy();
        expect(same(cardColor, s.token)).toBeTruthy();
        expect(same(ringColor, s.token)).toBeTruthy();
      }
    } finally {
      w.done();
    }
  }
}
