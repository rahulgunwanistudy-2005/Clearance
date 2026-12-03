import { CodeMesh, boxMesh } from "../Lens/Meshes";

/** Plain boxes for scale in the preview: yard, house, poles, car, fence, ladder, sign. */
@component
export class StandInYard extends BaseScriptComponent {
  @input yardMaterial!: Material;
  @input floorY: number = -160;
  @input poleZ: number = -600;
  @input halfSpan: number = 1750;

  onAwake(): void {
    // The glasses see a real yard, so this one is for the preview only.
    if (!global.deviceInfoSystem.isEditor()) {
      this.getSceneObject().enabled = false;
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
