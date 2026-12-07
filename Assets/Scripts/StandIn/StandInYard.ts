import { CodeMesh, boxMesh } from "../Lens/Meshes";

/** Plain boxes for scale in the preview: yard, house, poles, car, fence, ladder, sign. */
@component
export class StandInYard extends BaseScriptComponent {
  @input yardMaterial!: Material;
  @input floorY: number = -160;
  @input poleZ: number = -600;
  @input halfSpan: number = 1750;
  @input
  @hint("Street film: poles and cross-arms only, lighter so they show on an additive display (D57)")
  street: boolean = false;

  onAwake(): void {
    // The glasses see a real yard, so this one is for the preview only.
    if (!global.deviceInfoSystem.isEditor()) {
      this.getSceneObject().enabled = false;
      return;
    }
    if (this.street) {
      this.streetPoles();
      return;
    }
    const wallZ = this.poleZ + 400;
    this.box("Lawn", 3000, 4, 2000, 0, -2, wallZ - 200, new vec4(0.1, 0.2, 0.1, 1));
    this.box("Walls", 900, 540, 800, 0, 270, wallZ + 400, new vec4(0.45, 0.42, 0.38, 1));
    this.gable(900, 540, 750, wallZ, 800);
    for (const side of [-1, 1]) {
      this.box("Pole", 28, 820, 28, side * this.halfSpan, 410, this.poleZ, new vec4(0.25, 0.17, 0.1, 1));
      this.box("CrossArm", 20, 14, 120, side * this.halfSpan, 775, this.poleZ, new vec4(0.25, 0.17, 0.1, 1));
    }
    this.box("CarBody", 430, 70, 180, 900, 65, this.poleZ - 250, new vec4(0.2, 0.3, 0.45, 1));
    this.box("CarCabin", 220, 60, 165, 880, 130, this.poleZ - 250, new vec4(0.15, 0.2, 0.3, 1));
    for (let i = -7; i <= 7; i++) {
      this.box("FencePost", 8, 110, 8, i * 100, 55, this.poleZ - 100, new vec4(0.4, 0.35, 0.28, 1));
    }
    this.box("FenceRail", 1400, 8, 4, 0, 85, this.poleZ - 100, new vec4(0.4, 0.35, 0.28, 1));
    this.box("LadderRailL", 6, 800, 4, 478, 400, wallZ - 8, new vec4(0.8, 0.55, 0.1, 1));
    this.box("LadderRailR", 6, 800, 4, 518, 400, wallZ - 8, new vec4(0.8, 0.55, 0.1, 1));
    const sign = global.scene.createSceneObject("StandInSign");
    sign.setParent(this.getSceneObject());
    sign.getTransform().setWorldPosition(new vec3(-250, this.floorY + 100, this.poleZ - 92));
    const text = sign.createComponent("Component.Text") as Text;
    text.text = "Stand-in yard";
    text.size = 120;
  }

  /**
   * Two wooden poles with a cross-arm and insulators under the wire's ends. The heights follow
   * stand-in wire's defaults (low 690, a 18000); the yard does not read the wire.
   */
  private streetPoles(): void {
    const wood = new vec4(0.36, 0.29, 0.22, 1);
    const glass = new vec4(0.7, 0.8, 0.85, 1);
    const end = 690 + 18000 * (Math.cosh(this.halfSpan / 18000) - 1);
    for (const side of [-1, 1]) {
      const x = side * this.halfSpan;
      this.box("Pole", 30, 900, 30, x, 450, this.poleZ, wood);
      this.box("CrossArm", 14, 14, 180, x, end - 30, this.poleZ, wood);
      this.box("Brace", 8, 8, 70, x, end - 52, this.poleZ, wood);
      for (const dz of [-70, 70]) this.box("Insulator", 10, 18, 10, x, end - 14, this.poleZ + dz, glass);
      this.box("Insulator", 12, 20, 12, x, end - 10, this.poleZ, glass);
      this.box("NeutralBracket", 12, 10, 40, x, end - 64, this.poleZ, glass);
    }
  }

  private box(name: string, w: number, h: number, d: number, x: number, y: number, z: number, c: vec4): void {
    const m = new CodeMesh(this.getSceneObject(), name, this.yardMaterial, c);
    const b = boxMesh(w, h, d);
    m.set(b.pos, b.idx);
    m.object.getTransform().setWorldPosition(new vec3(x, this.floorY + y, z));
  }

  private gable(w: number, eave: number, ridge: number, z: number, depth: number): void {
    const h = w / 2;
    const pos = [-h, eave, 0, h, eave, 0, 0, ridge, 0, -h, eave, depth, h, eave, depth, 0, ridge, depth];
    const idx = [0, 1, 2, 3, 5, 4, 0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2];
    const m = new CodeMesh(this.getSceneObject(), "Gable", this.yardMaterial, new vec4(0.4, 0.25, 0.2, 1));
    m.set(pos, idx);
    m.object.getTransform().setWorldPosition(new vec3(0, this.floorY, z));
  }
}
