import { findSceneObjectByName, nextFrame, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { lowestPoint } from "../Core/catenary";
import { Frame } from "../Core/engine";
import { ClearanceController } from "../Lens/ClearanceController";
import { StandInWire } from "../StandIn/StandInWire";

const EYE = 160;

function need(name: string): SceneObject {
  const o = findSceneObjectByName(name);
  if (!o) throw new Error("Scene object not found: " + name);
  return o;
}

/**
 * Drives the Lens by moving the head and pinching. The stand-in is used two ways only:
 * to turn the head toward the wire, as a person's eyes would, and to grade the result.
 */
export class Walk {
  readonly lens: ClearanceController;
  readonly truth: StandInWire;

  constructor() {
    this.lens = need("Clearance").getComponent(ClearanceController.getTypeName()) as ClearanceController;
    this.truth = need("StandIn").getComponent(StandInWire.getTypeName()) as StandInWire;
  }

  get frame(): Frame {
    return this.lens.lastFrame;
  }
  get floor(): number {
    return this.truth.floorY;
  }
  get line(): number {
    return this.truth.poleZ;
  }

  /** Clears everything measured so far. */
  async reset(): Promise<void> {
    const c = this.lens.commands;
    c.setCarry(false);
    for (let i = 0; i < 10; i++) c.undo();
    c.setLadder(800);
    await nextFrame();
    expect(this.frame.phase).toBe("poleA");
    expect(this.frame.markers.baseCount).toBe(0);
  }

  /** Stands at x, out metres from the line (cm), looking at a point. */
  async look(x: number, out: number, at: vec3): Promise<void> {
    const p = new vec3(x, this.floor + EYE, this.line + out);
    // A camera looks down its own -Z, so +Z points away from the target.
    this.lens.setPoseOverride(p, quat.lookAt(p.sub(at), vec3.up()));
    await nextFrame();
  }

  /** Stands looking level at the line. */
  async stand(x: number, out: number): Promise<void> {
    await this.look(x, out, new vec3(x, this.floor + EYE, this.line + out - 1000));
  }

  async measure(): Promise<void> {
    const h = this.truth.halfSpan;
    for (const side of [-1, 1]) {
      await this.look(side * (h - 70), 394, new vec3(side * h, this.floor, this.line));
      this.lens.pinchNow();
      await nextFrame();
    }
    for (const x of [-0.8 * h, 0, 0.8 * h]) {
      await this.look(x, 600, this.truth.point(x));
      this.lens.pinchNow();
      await nextFrame();
    }
    expect(this.frame.phase).toBe("ready");
    // Lets the rings finish drawing in.
    await sleep(1500);
  }

  /** Lowest point of the fitted wire above the floor, cm. */
  get fitLow(): number {
    return lowestPoint(this.frame.wire.cat, this.frame.wire.frame.S).y;
  }

  /**
   * Lowest vertex of the drawn sleeve mesh, world cm (the sleeve object sits at the origin).
   * Reads the vertices, not aabbMin: in Lens Studio 5.25.1 the bounds of a MeshBuilder mesh
   * always take in the origin, so aabbMin.y read 0 for a sleeve that was 115 cm up (D36).
   */
  get sleeveBottom(): number {
    const v = this.lens.sleeveObject.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const p = v.mesh.getVertexDataForAttribute("position");
    let low = Infinity;
    for (let i = 1; i < p.length; i += 3) if (p[i] < low) low = p[i];
    return low;
  }

  done(): void {
    this.lens.commands.setCarry(false);
    this.lens.clearPoseOverride();
  }
}
