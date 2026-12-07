// Runs the real controller, views and scenarios against a small fake of Lens Studio.
// This catches coding mistakes. It is NOT a LEAF run and must never be reported as one.
import { beforeAll, describe, expect, it } from "vitest";
import { FakeObject, attach, frame, logs, material, objects } from "../fake-lens/studio";
import { mouse } from "../fake-lens/packages";

let lens: any;

beforeAll(async () => {
  const { ClearanceController } = await import("../../Assets/Scripts/Lens/ClearanceController");
  const { StandInWire } = await import("../../Assets/Scripts/StandIn/StandInWire");
  const { StandInYard } = await import("../../Assets/Scripts/StandIn/StandInYard");
  const cam = new FakeObject("Camera");
  lens = attach(new FakeObject("Clearance"), ClearanceController, {
    cameraObject: cam, lineMaterial: material(), humLow: {}, humHigh: {}, crackle: {}, thud: {}, chime: {},
  });
  attach(new FakeObject("StandIn"), StandInWire, { wireMaterial: material() });
  attach(new FakeObject("Yard"), StandInYard, { yardMaterial: material() });
  frame();
});

describe("dry run of the LEAF scenarios (fake Lens Studio)", () => {
  for (const id of ["C1", "C2", "C3", "C4", "C5", "Face", "Blind", "Card", "Perf", "CardRing"]) {
    it(id, async () => {
      logs.length = 0;
      const m = await import(`../../Assets/Scripts/Tests/${id}Scenario.ts`);
      await new m[`${id}Scenario`]().run();
      console.log("dry run:", logs.join(" | "));
    });
  }
  it("LeafIndex lists every scenario", async () => {
    const { LeafIndex } = await import("../../Assets/Scripts/Tests/LeafIndex");
    expect(LeafIndex.scenariosIndex.map((s: any) => s.id)).toEqual(["C1", "C2", "C3", "C4", "C5", "FACE", "BLIND", "CARD", "PERF", "CARDRING"]);
  });
});

describe("dry run of the controller", () => {
  it("a mouse pinch counts once, and not when it is aimed at a button", () => {
    const n = lens.pinchCount;
    mouse.isTriggering = true;
    for (let i = 0; i < 5; i++) frame();
    mouse.isTriggering = false;
    frame();
    expect(lens.pinchCount).toBe(n + 1);
    for (let i = 0; i < 30; i++) frame();
    mouse.currentInteractable = {};
    mouse.isTriggering = true;
    frame();
    mouse.isTriggering = false;
    mouse.currentInteractable = null;
    frame();
    expect(lens.pinchCount).toBe(n + 1);
  });
  it("the bands are drawn where the engine put them", () => {
    const t = objects.find((o) => o.name === "Bands")!.getTransform();
    const f = lens.lastFrame;
    const V = (globalThis as any).vec3;
    for (const band of ["red", "amber"] as const) {
      const src = f.bands[band].pos;
      const n = f.bands[band].n;
      const drawn = lens.bandMeshes[band].visual.mesh.vertices;
      // The mesh keeps spare vertices past n (CodeMesh.setCounted); each is a copy of vertex 0.
      expect(drawn.length / 8).toBeGreaterThanOrEqual(n);
      for (let k = n * 8; k < drawn.length; k++) expect(drawn[k]).toBe(drawn[k % 8]);
      for (let i = 0; i < n; i++) {
        const local = new V(drawn[i * 8], drawn[i * 8 + 1], drawn[i * 8 + 2]);
        const p = t.getWorldRotation().multiplyVec3(local).add(t.getWorldPosition());
        expect(Math.hypot(p.x - src[i * 3], p.y - src[i * 3 + 1], p.z - src[i * 3 + 2])).toBeLessThan(1e-6);
      }
    }
  });
});
