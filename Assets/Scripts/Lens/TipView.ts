import { Frame } from "../Core/engine";
import { CodeMesh } from "./Meshes";
import { RED, WHITE, dim } from "./Tokens";

const SPARKS = 10;

/** The ghost ladder, turned by the engine's own theta(t), plus simple sparks. */
export class TipView {
  readonly ladder: CodeMesh;
  readonly sparks: CodeMesh;
  private builtL = -1;
  private sparkT = -1;

  constructor(root: SceneObject, mat: Material) {
    this.ladder = new CodeMesh(root, "GhostLadder", mat, dim(WHITE, 0.6));
    this.sparks = new CodeMesh(root, "Sparks", mat, WHITE);
  }

  render(f: Frame, dt: number): void {
    const run = f.tip.run;
    const on = f.tip.active && run !== null;
    this.ladder.object.enabled = on;
    if (!on || !run) {
      this.sparks.object.enabled = false;
      this.sparkT = -1;
      return;
    }
    if (this.builtL !== run.L) this.buildLadder(run.L);
    const th = f.tip.theta;
    const along = new vec3(run.dirX * Math.sin(th), Math.cos(th), run.dirZ * Math.sin(th));
    const face = new vec3(run.dirX * Math.cos(th), -Math.sin(th), run.dirZ * Math.cos(th));
    const t = this.ladder.object.getTransform();
    t.setWorldPosition(new vec3(run.foot.x, run.foot.y, run.foot.z));
    t.setWorldRotation(quat.lookAt(face, along));
    this.updateSparks(f, dt);
  }

  private buildLadder(L: number): void {
    this.builtL = L;
    const pos: number[] = [];
    const idx: number[] = [];
    const bar = (x1: number, y1: number, x2: number, y2: number): void => {
      const k = pos.length / 3;
      pos.push(x1, y1, 0, x2, y1, 0, x2, y2, 0, x1, y2, 0);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    bar(-22, 0, -19, L);
    bar(19, 0, 22, L);
    for (let y = 30; y < L; y += 30) bar(-19, y - 1.2, 19, y + 1.2);
    this.ladder.set(pos, idx);
  }

  private updateSparks(f: Frame, dt: number): void {
    const c = f.tip.run ? f.tip.run.contact : null;
    this.sparks.object.enabled = f.tip.contacted && c !== null;
    if (!f.tip.contacted || !c) return;
    if (this.sparkT < 0) {
      this.sparkT = 0;
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i < SPARKS; i++) {
        // Golden-angle directions: even in all directions, the same every time.
        const y = 1 - (2 * (i + 0.5)) / SPARKS;
        const r = Math.sqrt(1 - y * y);
        const a = i * 2.39996;
        const x = r * Math.cos(a);
        const z = r * Math.sin(a);
        const k = pos.length / 3;
        pos.push(x * 12, y * 12, z * 12, x * 34, y * 34 - 2, z * 34, x * 34, y * 34 + 2, z * 34);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 1);
      }
      this.sparks.set(pos, idx);
      this.sparks.object.getTransform().setWorldPosition(new vec3(c.spark.x, c.spark.y, c.spark.z));
    }
    this.sparkT += dt;
    const k = 0.4 + Math.min(1, this.sparkT * 3);
    this.sparks.object.getTransform().setLocalScale(new vec3(k, k, k));
    this.sparks.setColor(dim(this.sparkT < 0.15 ? WHITE : RED, Math.max(0, 1 - this.sparkT)));
  }
}
