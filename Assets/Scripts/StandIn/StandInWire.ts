import { CodeMesh } from "../Lens/Meshes";

/**
 * The real answer, for the preview yard only. The engine must never see this file.
 * Nothing imports it except LEAF tests, and those only to grade.
 */
@component
export class StandInWire extends BaseScriptComponent {
  @input wireMaterial!: Material;
  @input floorY: number = -160;
  @input poleZ: number = -600;
  @input halfSpan: number = 1750;
  @input
  @hint("Lowest point above the floor, cm")
  low: number = 690;
  @input
  @hint("Catenary a. 18000 is an ordinary sag. See docs/DECISIONS.md D12")
  a: number = 18000;
  @input
  @hint("Wire colour. Grey for the yard; lighter for the street film so it shows on an additive display")
  wireColor: vec4 = new vec4(0.35, 0.35, 0.38, 1);

  private mesh!: CodeMesh;
  private neutral!: CodeMesh;

  onAwake(): void {
    const root = this.getSceneObject();
    const grey = this.wireColor;
    this.mesh = new CodeMesh(root, "StandInConductor", this.wireMaterial, grey);
    this.neutral = new CodeMesh(root, "StandInNeutral", this.wireMaterial, grey);
    this.rebuild();
  }

  /** World point at offset x from mid-span. For grading. */
  point(x: number): vec3 {
    const y = this.low + this.a * (Math.cosh(x / this.a) - 1);
    return new vec3(x, this.floorY + y, this.poleZ);
  }

  raise(cm: number): void {
    this.low += cm;
    this.rebuild();
  }

  private rebuild(): void {
    this.draw(this.mesh, 0);
    this.draw(this.neutral, -60);
  }

  private draw(m: CodeMesh, drop: number): void {
    const pos: number[] = [];
    const idx: number[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const p = this.point(-this.halfSpan + (2 * this.halfSpan * i) / steps);
      const y = p.y + drop;
      pos.push(p.x, y - 1.2, p.z - 1.2, p.x, y - 1.2, p.z + 1.2, p.x, y + 1.2, p.z);
      if (i === steps) continue;
      const k = i * 3;
      for (let e = 0; e < 3; e++) {
        const n = (e + 1) % 3;
        idx.push(k + e, k + 3 + e, k + n, k + 3 + e, k + 3 + n, k + n);
      }
    }
    m.set(pos, idx);
  }
}
