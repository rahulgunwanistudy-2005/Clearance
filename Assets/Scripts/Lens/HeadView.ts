import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { ButtonId } from "../Core/card";
import { LADDERS_CM } from "../Core/constants";
import { Frame } from "../Core/engine";
import { CodeMesh, chevronMesh, discMesh } from "./Meshes";
import { AMBER, RED, WHITE } from "./Tokens";

const CARD_DIST = 80;
const CARD_DROP = 10;
const FOLLOW_TAU = 0.35;
/** The card holds still while a hand is on one of its buttons, and this long after, s. */
const HOLD_S = 0.4;
/** Arrow distance from the view centre, cm at ARROW_DEPTH. Pushed further out to clear the card. */
const ARROW_RADIUS = 14;
const ARROW_DEPTH = 60;
/** About 19 degrees: still inside the display in the SPECS preview. */
const ARROW_MAX = 21;
/** Half the chevron (it is 3 cm across) plus a little air, cm at ARROW_DEPTH. */
const ARROW_CLEAR = 2.5;
/** Line pitch as a share of the font's own. At 1 the pitch was 2.7 times the capital height. */
const LINE_SPACING = 0.7;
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
  /** How far the card's top edge sits above eye level as seen from the eye, radians. */
  get topAngle(): number {
    return Math.atan2(this.top - CARD_DROP, CARD_DIST);
  }
  private placed = false;
  /** The card's outline in its own space, cm, kept from the last layout. */
  private top = 0;
  private bottom = 0;
  /** Where the arrow goes, cm on the plane ARROW_DEPTH in front of the eye. Set by placeArrow. */
  private ax = 0;
  private ay = 0;
  private hold = 0;
  /** The head pose and arrow state of the last render, for covers(). */
  private eye = new vec3(0, 0, 0);
  private view = quat.quatIdentity();
  private arrowOn = false;

  constructor(root: SceneObject, mat: Material, textSize: number, font: Font | undefined, onPress: (id: ButtonId) => void) {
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
    if (font) this.line.font = font;
    this.line.size = textSize;
    this.line.textFill.color = WHITE;
    this.line.layoutRect = Rect.create(-LINE_WIDTH / 2, LINE_WIDTH / 2, -2, 2);
    this.line.horizontalOverflow = HorizontalOverflow.Wrap;
    this.line.lineSpacing = LINE_SPACING;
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
      if (font) text.font = font;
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

  /** aimed: the UI element a hand or the mouse is on this frame, or null. */
  render(f: Frame, pos: vec3, rot: quat, dt: number, aimed: SceneObject | null): void {
    const fwd = rot.multiplyVec3(new vec3(0, 0, -1));
    const measuring = f.phase !== "ready";
    this.dot.object.enabled = measuring;
    if (measuring) this.pin(this.dot.object, pos.add(fwd.uniformScale(100)), rot);

    this.arrow.object.enabled = f.offscreenArrow.visible;
    this.arrowOn = f.offscreenArrow.visible;
    this.eye = pos;
    this.view = rot;
    if (f.offscreenArrow.visible) {
      const a = f.offscreenArrow.angle;
      this.placeArrow(Math.cos(a), Math.sin(a), pos, rot);
      const edge = rot.multiplyVec3(new vec3(this.ax, this.ay, -ARROW_DEPTH));
      const turn = rot.multiply(quat.angleAxis(a, vec3.forward()));
      this.pin(this.arrow.object, pos.add(edge), turn);
      this.arrow.setColor(f.here.band === "RED" ? RED : AMBER);
    }

    this.card.enabled = !f.carrying;
    if (f.carrying) {
      this.placed = false;
      return;
    }
    // A button that drifts away under the hand misses the press, so the card waits.
    let onCard = false;
    for (let i = 0; i < 2; i++) if (aimed !== null && this.slots[i].object === aimed) onCard = true;
    this.hold = onCard ? HOLD_S : Math.max(0, this.hold - dt);
    if (this.hold === 0 || !this.placed) this.follow(pos, fwd, dt);
    const text = f.message !== "" ? f.message : f.prompt;
    const key = text + "|" + f.buttons.join(",") + "|" + f.ladderCm;
    if (key === this.shown) return;
    this.shown = key;
    this.line.text = text;
    // The buttons stay at the card's anchor and the wrapped line grows upward from just above
    // them, so a long red or amber line does not push the buttons out of view.
    const lo = this.line.getSceneObject().getTransform();
    lo.setLocalPosition(new vec3(0, 0, 0));
    const box = this.line.getBoundingBox();
    const lift = BUTTON_H / 2 + GAP - box.bottom;
    lo.setLocalPosition(new vec3(0, lift, 0));
    this.top = lift + box.top;
    this.bottom = f.buttons.length > 0 ? -(f.buttons.length - 1) * (BUTTON_H + GAP) - BUTTON_H / 2 : lift + box.bottom;
    for (let i = 0; i < 2; i++) {
      const s = this.slots[i];
      s.id = i < f.buttons.length ? f.buttons[i] : null;
      s.object.enabled = s.id !== null;
      if (s.id) s.text.text = label(s.id, f);
      s.object.getTransform().setLocalPosition(new vec3(0, -i * (BUTTON_H + GAP), 0));
    }
  }

  /**
   * Puts the arrow along (dx, dy) from the view centre, pushed out until it is off the card as
   * seen from the eye. The card's corners are projected onto the arrow's plane, ARROW_DEPTH in
   * front of the eye. Sets ax, ay.
   */
  private placeArrow(dx: number, dy: number, pos: vec3, rot: quat): void {
    this.ax = dx * ARROW_RADIUS;
    this.ay = dy * ARROW_RADIUS;
    if (!this.card.enabled || !this.placed) return;
    const t = this.card.getTransform();
    const c = t.getWorldPosition();
    const cr = t.getWorldRotation();
    const inv = rot.invert();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let k = 0; k < 4; k++) {
      const corner = new vec3(k % 2 === 0 ? -LINE_WIDTH / 2 : LINE_WIDTH / 2, k < 2 ? this.bottom : this.top, 0);
      const v = inv.multiplyVec3(c.add(cr.multiplyVec3(corner)).sub(pos));
      if (v.z > -1) return;
      const px = (v.x * ARROW_DEPTH) / -v.z;
      const py = (v.y * ARROW_DEPTH) / -v.z;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px);
      y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    // The card's outline, grown by ARROW_CLEAR.
    x0 -= ARROW_CLEAR; x1 += ARROW_CLEAR; y0 -= ARROW_CLEAR; y1 += ARROW_CLEAR;
    if (this.ax < x0 || this.ax > x1 || this.ay < y0 || this.ay > y1) return;
    // The edge the ray leaves by, and how far along the ray that is.
    const ex = dx > 0 ? x1 : x0;
    const ey = dy > 0 ? y1 : y0;
    const tx = Math.abs(dx) > 1e-6 ? ex / dx : Infinity;
    const ty = Math.abs(dy) > 1e-6 ? ey / dy : Infinity;
    const out = Math.min(tx, ty);
    if (out <= ARROW_MAX) {
      this.ax = dx * out;
      this.ay = dy * out;
      return;
    }
    // Leaving along the ray would put the arrow past the display's edge (a diagonal past a
    // corner, say). Slide it along that edge toward the centre instead; its turn still points
    // the true way.
    if (ty <= tx) {
      const room = Math.sqrt(Math.max(0, ARROW_MAX * ARROW_MAX - ey * ey));
      this.ax = Math.max(-room, Math.min(room, dx * ty));
      this.ay = ey;
    } else {
      const room = Math.sqrt(Math.max(0, ARROW_MAX * ARROW_MAX - ex * ex));
      this.ax = ex;
      this.ay = Math.max(-room, Math.min(room, dy * tx));
    }
  }

  /**
   * True when the edge arrow is showing and the outline of these world points, as seen from the
   * eye and grown by ARROW_CLEAR, takes in the arrow. Uses the pose of the last render.
   */
  covers(pts: vec3[]): boolean {
    if (!this.arrowOn) return false;
    const inv = this.view.invert();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let k = 0; k < pts.length; k++) {
      const v = inv.multiplyVec3(pts[k].sub(this.eye));
      // A point beside or behind the eye: the outline cannot be drawn on the arrow's plane.
      if (v.z > -1) return false;
      const px = (v.x * ARROW_DEPTH) / -v.z;
      const py = (v.y * ARROW_DEPTH) / -v.z;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px);
      y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    return this.ax >= x0 - ARROW_CLEAR && this.ax <= x1 + ARROW_CLEAR &&
      this.ay >= y0 - ARROW_CLEAR && this.ay <= y1 + ARROW_CLEAR;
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
