import { Strip } from "../Core/bands";
import { Frame } from "../Core/engine";
import { SleeveMesh, sleeveMesh } from "../Core/sleeve";
import { latOf, sOf } from "../Core/span";
import { CodeMesh, crossMesh, ringMesh } from "./Meshes";
import { AMBER, GREEN, RED, WHITE, bandColor, dim } from "./Tokens";

const DRAW_IN_S = 1.2;
const BLOOM_S = 0.6;
/** Signs are sized to look as tall as the card's text, which sits this far from the eye, cm. */
const CARD_DIST = 80;
/** Closer than this a sign stops shrinking, cm. */
const SIGN_NEAR = 100;
/** Further than this it stops growing, so the pole signs (about 20 m off) do not spread over the span. */
const SIGN_FAR = 1000;
/** Air between the card's top edge and a sign's bottom edge, as seen from the eye, radians (2 degrees). */
const SIGN_GAP = 0.035;
/** Stalk width at the card's distance, cm. It scales like the sign. */
const STALK_W = 0.3;
/**
 * Closer than this the wearer is already at the sign's spot and the ring at their feet says the
 * same thing, so the sign and stalk hide. Without it a sign pinned where the wearer stands sits
 * a few cm in front of the eye, over the card. cm, across the ground.
 */
const SIGN_HIDE = 150;

/** A label fixed to a spot on the ground, floated up out of the card's way, on a thin stalk. */
interface Sign {
  object: SceneObject;
  stalk: CodeMesh;
  /** Bottom edge of the text in its own space, cm at scale 1. */
  base: number;
  x: number;
  z: number;
  ground: number;
  on: boolean;
}

/** Everything fixed to the world: pole rings, ticks, sleeve, bands, the here-ring. */
export class WorldView {
  readonly sleeve: CodeMesh;
  readonly bands: { red: CodeMesh; amber: CodeMesh };
  private readonly hair: CodeMesh;
  private readonly edges: { red: CodeMesh; amber: CodeMesh; green: CodeMesh };
  private readonly bandRoot: SceneObject;
  private readonly bases: CodeMesh[] = [];
  private readonly ticks: CodeMesh[] = [];
  private readonly here: CodeMesh;
  private readonly label: Sign;
  private readonly ends: Sign[] = [];
  private mesh: SleeveMesh | null = null;
  private wireVersion = -1;
  private bandsVersion = -1;
  private ringsShown = 0;
  private drawT = 0;
  private bloomT = 0;
  private hereBand = "";
  private wasReady = false;
  private readonly textSize: number;
  private readonly font: Font | undefined;

  constructor(root: SceneObject, mat: Material, textSize: number, font?: Font) {
    this.textSize = textSize;
    this.font = font;
    this.sleeve = new CodeMesh(root, "Sleeve", mat, dim(RED, 0.85));
    this.hair = new CodeMesh(root, "SleeveHairlines", mat, dim(RED, 0.25));
    this.bandRoot = global.scene.createSceneObject("Bands");
    this.bandRoot.setParent(root);
    this.bands = {
      red: new CodeMesh(this.bandRoot, "BandRed", mat, dim(RED, 0.28)),
      amber: new CodeMesh(this.bandRoot, "BandAmber", mat, dim(AMBER, 0.14)),
    };
    this.edges = {
      red: new CodeMesh(this.bandRoot, "EdgeRed", mat, RED),
      amber: new CodeMesh(this.bandRoot, "EdgeAmber", mat, AMBER),
      green: new CodeMesh(this.bandRoot, "EdgeGreen", mat, dim(GREEN, 0.7)),
    };
    const ring = ringMesh(15, 2);
    for (let i = 0; i < 2; i++) {
      const b = new CodeMesh(root, "PoleBase" + i, mat, WHITE);
      b.set(ring.pos, ring.idx);
      this.bases.push(b);
    }
    const cross = crossMesh(6, 0.8);
    for (let i = 0; i < 5; i++) {
      const t = new CodeMesh(root, "Tick" + i, mat, WHITE);
      t.set(cross.pos, cross.idx);
      this.ticks.push(t);
    }
    const hr = ringMesh(20, 3);
    this.here = new CodeMesh(root, "HereRing", mat, GREEN);
    this.here.set(hr.pos, hr.idx);
    this.label = this.sign(root, mat, "WorkHere", "Work here", GREEN);
    // One line: above a 5-line amber card the SPECS display has room for one line of sign text.
    // The sign stands 1 m past its pole, so "here" is past the poles.
    for (let i = 0; i < 2; i++) {
      this.ends.push(this.sign(root, mat, "PastPole" + i, "Not measured here", WHITE));
    }
  }

  private sign(root: SceneObject, mat: Material, name: string, words: string, color: vec4): Sign {
    const o = global.scene.createSceneObject(name);
    o.setParent(root);
    const t = o.createComponent("Component.Text") as Text;
    if (this.font) t.font = this.font;
    t.size = this.textSize;
    t.lineSpacing = 0.7;
    t.text = words;
    t.textFill.color = color;
    o.enabled = false;
    const stalk = new CodeMesh(root, name + "Stalk", mat, dim(color, 0.5));
    stalk.set([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], [0, 1, 2, 0, 2, 3]);
    stalk.object.enabled = false;
    return { object: o, stalk, base: t.getBoundingBox().bottom, x: 0, z: 0, ground: 0, on: false };
  }

  private show(s: Sign, on: boolean): void {
    s.on = on;
    s.object.enabled = on;
    s.stalk.object.enabled = on;
  }

  /**
   * eye: the wearer's head. cardTop: how far the card's top edge sits above eye level as seen
   * from the eye, radians (HeadView.topAngle).
   */
  render(f: Frame, dt: number, eye: vec3, cardTop: number): void {
    const ready = f.phase === "ready";
    for (let i = 0; i < 2; i++) this.place(this.bases[i], i < f.markers.baseCount, f.markers.bases[i], 1);
    for (let i = 0; i < 5; i++) this.place(this.ticks[i], i < f.markers.sightCount, f.markers.sights[i], 0);
    this.place(this.here, ready, f.here.pos, 1.5);
    if (f.here.band !== this.hereBand) {
      this.hereBand = f.here.band;
      this.here.setColor(bandColor(f.here.band));
    }
    this.bandRoot.enabled = ready;
    if (!ready) {
      this.sleeve.object.enabled = false;
      this.hair.object.enabled = false;
      this.show(this.label, false);
      for (const e of this.ends) this.show(e, false);
      this.wasReady = false;
      return;
    }
    if (f.wireVersion !== this.wireVersion || !this.wasReady) this.buildSleeve(f);
    if (f.bandsVersion !== this.bandsVersion || !this.wasReady) this.buildBands(f);
    this.wasReady = true;
    this.drawIn(dt);
    this.bloom(dt);
    this.placeSign(this.label, eye, cardTop);
    for (const e of this.ends) this.placeSign(e, eye, cardTop);
    const flash = f.tip.contacted ? 1 : 0.85;
    this.sleeve.setColor(dim(RED, flash));
  }

  private place(m: CodeMesh, on: boolean, p: { x: number; y: number; z: number }, lift: number): void {
    m.object.enabled = on;
    if (on) m.object.getTransform().setWorldPosition(new vec3(p.x, p.y + lift, p.z));
  }

  private buildSleeve(f: Frame): void {
    this.wireVersion = f.wireVersion;
    this.mesh = sleeveMesh(f.wire, f.sleeveR);
    this.sleeve.set(this.mesh.pos, this.mesh.ringIdx.slice(0, this.mesh.perRing));
    this.hair.set(this.mesh.pos, this.mesh.hairIdx);
    this.ringsShown = 1;
    this.drawT = 0;
  }

  /** Rings appear from one pole to the other, once. */
  private drawIn(dt: number): void {
    const m = this.mesh;
    if (!m || this.ringsShown >= m.rings) return;
    this.drawT += dt;
    const want = Math.min(m.rings, Math.ceil((this.drawT / DRAW_IN_S) * m.rings));
    if (want <= this.ringsShown) return;
    this.sleeve.append(m.ringIdx.slice(this.ringsShown * m.perRing, want * m.perRing));
    this.ringsShown = want;
  }

  private buildBands(f: Frame): void {
    this.bandsVersion = f.bandsVersion;
    const fr = f.wire.frame;
    const t = this.bandRoot.getTransform();
    t.setWorldPosition(new vec3(fr.A.x, fr.A.y, fr.A.z));
    t.setWorldRotation(quat.lookAt(new vec3(-fr.u.x, 0, -fr.u.z), vec3.up()));
    // Local x runs across the line and local z back along it, so growing x blooms outward.
    const local = (s: Strip): number[] => {
      const out = new Array<number>(s.pos.length);
      for (let i = 0; i < s.pos.length; i += 3) {
        out[i] = latOf(fr, s.pos[i], s.pos[i + 2]);
        out[i + 1] = s.pos[i + 1] - fr.floorY;
        out[i + 2] = -sOf(fr, s.pos[i], s.pos[i + 2]);
      }
      return out;
    };
    const put = (m: CodeMesh, s: Strip): void => m.set(local(s), s.idx, s.alpha);
    put(this.bands.red, f.bands.red);
    put(this.bands.amber, f.bands.amber);
    put(this.edges.red, f.bands.redEdge);
    put(this.edges.amber, f.bands.amberEdge);
    put(this.edges.green, f.bands.greenEdge);
    this.bloomT = 0;
    const mid = Math.floor(f.bands.stations.length / 2);
    const s = f.bands.stations[mid];
    const lat = f.bands.wAmber[mid] + 60;
    this.pinSign(this.label, fr.A.x + fr.u.x * s + fr.n.x * lat, fr.A.y, fr.A.z + fr.u.z * s + fr.n.z * lat);
    this.show(this.label, lat > 60);
    for (let i = 0; i < 2; i++) {
      const e = i === 0 ? -100 : fr.S + 100;
      this.pinSign(this.ends[i], fr.A.x + fr.u.x * e, fr.A.y, fr.A.z + fr.u.z * e);
      this.show(this.ends[i], true);
    }
  }

  private pinSign(s: Sign, x: number, ground: number, z: number): void {
    s.x = x;
    s.ground = ground;
    s.z = z;
  }

  /**
   * Turns a sign toward the wearer, scales it so its letters look as tall as the card's, and
   * lifts it until its bottom edge sits just above the card's top edge as seen from the eye.
   * The card is fixed to the head, so a sign low in the view would always be behind it.
   * Scales the transform, not Text.size: in 5.25.1 a size above 800 reads back as 800.
   */
  private placeSign(s: Sign, eye: vec3, cardTop: number): void {
    if (!s.on) return;
    const dx = eye.x - s.x;
    const dz = eye.z - s.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    const near = d < SIGN_HIDE;
    s.object.enabled = !near;
    s.stalk.object.enabled = !near;
    if (near) return;
    const k = Math.min(SIGN_FAR, Math.max(SIGN_NEAR, d)) / CARD_DIST;
    const bottom = Math.max(s.ground + 20, eye.y + d * Math.tan(cardTop + SIGN_GAP));
    const turn = d > 1 ? quat.lookAt(new vec3(dx, 0, dz), vec3.up()) : s.object.getTransform().getWorldRotation();
    const t = s.object.getTransform();
    t.setLocalScale(new vec3(k, k, k));
    t.setWorldRotation(turn);
    t.setWorldPosition(new vec3(s.x, bottom - s.base * k, s.z));
    const st = s.stalk.object.getTransform();
    st.setWorldPosition(new vec3(s.x, s.ground, s.z));
    st.setWorldRotation(turn);
    st.setLocalScale(new vec3(STALK_W * k, Math.max(1, bottom - s.ground - 10), 1));
  }

  private bloom(dt: number): void {
    if (this.bloomT >= 1) return;
    this.bloomT = Math.min(1, this.bloomT + dt / BLOOM_S);
    const k = 1 - (1 - this.bloomT) * (1 - this.bloomT);
    this.bandRoot.getTransform().setLocalScale(new vec3(Math.max(0.001, k), 1, 1));
  }
}
