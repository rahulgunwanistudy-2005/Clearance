import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { ButtonId } from "../Core/card";
import { LADDERS_CM } from "../Core/constants";
import { Frame } from "../Core/engine";
import { CodeMesh, chevronMesh, discMesh } from "./Meshes";
import { AMBER, RED, WHITE } from "./Tokens";

const CARD_DIST = 80;
const CARD_DROP = 10;
const FOLLOW_TAU = 0.35;
const ARROW_RADIUS = 14;
/** The card line wraps inside this width, cm. At 2.2 cm capitals one line holds about 20 letters. */
const LINE_WIDTH = 44;
/** Buttons are stacked, not side by side: two labels at full size are wider than the view. */
const BUTTON_W = 40;
const BUTTON_H = 6.5;
const GAP = 1.5;

function label(id: ButtonId, f: Frame): string {
  if (id === "undo") return "Undo";
  if (id === "ladder") {
    const next = LADDERS_CM[(LADDERS_CM.indexOf(f.ladderCm) + 1) % LADDERS_CM.length];
    return `Use ${Math.round(next / 100)} m ladder`;
  }
  if (id === "carry") return "Carry ladder";
  if (id === "tip") return "What if it tips?";
  return "More";
}

/** Everything that follows the head: the dot, the card, the edge arrow. */
export class HeadView {
  readonly card: SceneObject;
  readonly line: Text;
  private readonly dot: CodeMesh;
  private readonly arrow: CodeMesh;
  private readonly slots: { object: SceneObject; text: Text; id: ButtonId | null }[] = [];
  private shown = "";
  private placed = false;

  constructor(root: SceneObject, mat: Material, textSize: number, onPress: (id: ButtonId) => void) {
    this.dot = new CodeMesh(root, "Reticle", mat, WHITE);
    const d = discMesh(0.6);
    this.dot.set(d.pos, d.idx);
    this.arrow = new CodeMesh(root, "EdgeArrow", mat, AMBER);
    const c = chevronMesh(3);
    this.arrow.set(c.pos, c.idx);
    this.card = global.scene.createSceneObject("StepCard");
    this.card.setParent(root);
    const lo = this.child("CardLine", new vec3(0, 0, 0));
    this.line = lo.createComponent("Component.Text") as Text;
    this.line.size = textSize;
    this.line.textFill.color = WHITE;
    this.line.layoutRect = Rect.create(-LINE_WIDTH / 2, LINE_WIDTH / 2, -2, 2);
    this.line.horizontalOverflow = HorizontalOverflow.Wrap;
    for (let i = 0; i < 2; i++) {
      const o = this.child("CardButton" + i, new vec3(0, -2, 0));
      const b = o.createComponent(Button.getTypeName()) as Button;
      b.setVariant({ theme: "System3", shape: "Capsule", style: "Ghost" });
      b.size = new vec3(BUTTON_W, BUTTON_H, 1);
      b.initialize();
      const to = global.scene.createSceneObject("Label");
      to.setParent(o);
      to.getTransform().setLocalPosition(new vec3(0, 0, 0.65));
      const text = to.createComponent("Component.Text") as Text;
      text.size = textSize;
      text.textFill.color = WHITE;
      const slot = { object: o, text, id: null as ButtonId | null };
      b.onTriggerUp.add(() => {
        if (slot.id) onPress(slot.id);
      });
      this.slots.push(slot);
    }
  }

  private child(name: string, at: vec3): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.card);
    o.getTransform().setLocalPosition(at);
    return o;
  }

  render(f: Frame, pos: vec3, rot: quat, dt: number): void {
    const fwd = rot.multiplyVec3(new vec3(0, 0, -1));
    const measuring = f.phase !== "ready";
    this.dot.object.enabled = measuring;
    if (measuring) this.pin(this.dot.object, pos.add(fwd.uniformScale(100)), rot);

    this.arrow.object.enabled = f.offscreenArrow.visible;
    if (f.offscreenArrow.visible) {
      const a = f.offscreenArrow.angle;
      const edge = rot.multiplyVec3(new vec3(Math.cos(a) * ARROW_RADIUS, Math.sin(a) * ARROW_RADIUS, -60));
      const turn = rot.multiply(quat.angleAxis(a, vec3.forward()));
      this.pin(this.arrow.object, pos.add(edge), turn);
      this.arrow.setColor(f.here.band === "RED" ? RED : AMBER);
    }

    this.card.enabled = !f.carrying;
    if (f.carrying) {
      this.placed = false;
      return;
    }
    this.follow(pos, fwd, dt);
    const text = f.message !== "" ? f.message : f.prompt;
    const key = text + "|" + f.buttons.join(",") + "|" + f.ladderCm;
    if (key === this.shown) return;
    this.shown = key;
    this.line.text = text;
    // The buttons stay at the card's anchor and the wrapped line grows upward from just above
    // them, so a long red or amber line does not push the buttons out of view.
    const lo = this.line.getSceneObject().getTransform();
    lo.setLocalPosition(new vec3(0, 0, 0));
    const lift = BUTTON_H / 2 + GAP - this.line.getBoundingBox().bottom;
    lo.setLocalPosition(new vec3(0, lift, 0));
    for (let i = 0; i < 2; i++) {
      const s = this.slots[i];
      s.id = i < f.buttons.length ? f.buttons[i] : null;
      s.object.enabled = s.id !== null;
      if (s.id) s.text.text = label(s.id, f);
      s.object.getTransform().setLocalPosition(new vec3(0, -i * (BUTTON_H + GAP), 0));
    }
  }

  private pin(o: SceneObject, p: vec3, r: quat): void {
    o.getTransform().setWorldPosition(p);
    o.getTransform().setWorldRotation(r);
  }

  /** The card drifts after the head, staying level and facing the wearer. */
  private follow(pos: vec3, fwd: vec3, dt: number): void {
    const flat = Math.sqrt(fwd.x * fwd.x + fwd.z * fwd.z);
    // Looking almost straight up or down, the card stays where it is.
    if (flat < 0.2 && this.placed) return;
    const k = CARD_DIST / Math.max(flat, 0.2);
    const want = new vec3(pos.x + fwd.x * k, pos.y - CARD_DROP, pos.z + fwd.z * k);
    const t = this.card.getTransform();
    const now = t.getWorldPosition();
    const a = this.placed ? 1 - Math.exp(-dt / FOLLOW_TAU) : 1;
    this.placed = true;
    const p = new vec3(now.x + (want.x - now.x) * a, now.y + (want.y - now.y) * a, now.z + (want.z - now.z) * a);
    t.setWorldPosition(p);
    t.setWorldRotation(quat.lookAt(new vec3(pos.x - p.x, 0, pos.z - p.z), vec3.up()));
  }
}
