import { ButtonId } from "../Core/card";
import { ClearanceController } from "../Lens/ClearanceController";
import { CodeMesh, ringMesh } from "../Lens/Meshes";
import { WHITE, dim } from "../Lens/Tokens";

/** How long the head sits on an action's pose before the action, s. */
const ACT_DELAY_S = 0.35;
/** How close the head must be to that pose: cm and degrees. */
const AT_CM = 2;
const AT_DEG = 0.25;
/** The pinch mark: a ring at the reticle that opens and fades. */
const MARK_S = 0.45;
const MARK_DIST = 100;

const PRESSES: ButtonId[] = ["undo", "ladder", "more", "carry", "tip"];

interface Key {
  pos: number[];
  at: number[];
  do?: string;
}

/**
 * Plays the film. Off unless `play` is set; LEAF runs never turn it on.
 *
 * The head is moved from outside the Lens (the recording preview walks it along `path`). Each
 * key of the path with a `do` word is an action: when the head has sat on that key's pose for
 * ACT_DELAY_S, the director does what a wearer would there: pinch, press a card button, or put
 * the ladder down. Actions go in order, so the clocks of the editor and the Lens never matter.
 * The director never reads the stand-in wire.
 */
@component
export class DemoDirector extends BaseScriptComponent {
  @input play: boolean = false;
  @input clearance!: SceneObject;
  @input cameraObject!: SceneObject;
  @input lineMaterial!: Material;
  @input
  @hint('JSON: {"keys": [{"pos": [x,y,z], "at": [x,y,z], "move": s, "hold": s, "do": word}]}')
  path: string = "";

  private ctrl!: ClearanceController;
  private acts: { pos: vec3; fwd: vec3; word: string }[] = [];
  private next = 0;
  private sat = 0;
  private logT = 0;
  private mark!: CodeMesh;
  private markT = 0;
  private markPos = new vec3(0, 0, 0);
  private markRot = quat.quatIdentity();

  onAwake(): void {
    if (!this.play || this.path === "") return;
    const keys: Key[] = JSON.parse(this.path).keys;
    for (const k of keys) {
      if (!k.do) continue;
      const pos = new vec3(k.pos[0], k.pos[1], k.pos[2]);
      const fwd = new vec3(k.at[0], k.at[1], k.at[2]).sub(pos).normalize();
      this.acts.push({ pos, fwd, word: k.do });
    }
    this.createEvent("OnStartEvent").bind(() => {
      this.ctrl = this.clearance.getComponent(ClearanceController.getTypeName()) as ClearanceController;
      this.mark = new CodeMesh(this.getSceneObject(), "PinchMark", this.lineMaterial, WHITE);
      const r = ringMesh(1, 0.18);
      this.mark.set(r.pos, r.idx);
      this.mark.object.enabled = false;
      print("DEMO: " + this.acts.length + " actions");
    });
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  private tick(): void {
    const dt = getDeltaTime();
    this.drawMark(dt);
    if (!this.ctrl || this.next >= this.acts.length) return;
    const c = this.cameraObject.getTransform();
    const pos = c.getWorldPosition();
    const fwd = c.getWorldRotation().multiplyVec3(new vec3(0, 0, -1));
    const a = this.acts[this.next];
    const cm = pos.distance(a.pos);
    const deg = (fwd.distance(a.fwd) * 180) / Math.PI;
    this.sat = cm < AT_CM && deg < AT_DEG ? this.sat + dt : 0;
    this.logT += dt;
    if (this.logT > 3) {
      this.logT = 0;
      print("DEMO waiting for " + a.word + " " + this.next + ": " + cm.toFixed(1) + " cm, " + deg.toFixed(2) + " deg");
    }
    if (this.sat >= ACT_DELAY_S) {
      this.sat = 0;
      this.next++;
      this.act(a.word, getTime());
    }
  }

  private act(word: string, t: number): void {
    const f = this.ctrl.lastFrame;
    print("DEMO at " + t.toFixed(2) + " s: " + word + " (phase " + f.phase + ", band " + f.here.band + ")");
    if (word === "pinch") {
      this.ctrl.pinchNow();
      const c = this.cameraObject.getTransform();
      const rot = c.getWorldRotation();
      this.markPos = c.getWorldPosition().add(rot.multiplyVec3(new vec3(0, 0, -MARK_DIST)));
      this.markRot = rot.multiply(quat.angleAxis(Math.PI / 2, vec3.right()));
      this.markT = MARK_S;
    } else if (word === "drop") {
      this.ctrl.commands.setCarry(false);
    } else if (PRESSES.indexOf(word as ButtonId) >= 0) {
      if (!this.ctrl.pressCard(word as ButtonId)) print("DEMO: no " + word + " button on the card");
    }
  }

  private drawMark(dt: number): void {
    if (!this.mark) return;
    this.markT = Math.max(0, this.markT - dt);
    this.mark.object.enabled = this.markT > 0;
    if (this.markT === 0) return;
    const k = 1 - this.markT / MARK_S;
    const tr = this.mark.object.getTransform();
    tr.setWorldPosition(this.markPos);
    tr.setWorldRotation(this.markRot);
    const s = 0.6 + 2.2 * k;
    tr.setWorldScale(new vec3(s, s, s));
    this.mark.setColor(dim(WHITE, 1 - k));
  }
}
