import { humGain, humPitch, humPosition, smooth } from "./audio";
import { Bands, makeBands, stripMeshes } from "./bands";
import { ButtonId, cardButtons, measurePrompt, readyLine } from "./card";
import { Band, classify, makeVerdict, moveHint } from "./clearance";
import { Config, DEFAULT_LADDER_CM, LADDERS_CM, defaultConfig } from "./constants";
import { MSG, MeasurementSession, Phase } from "./measure";
import { pointPolyline } from "./geometry";
import { Ray } from "./rays";
import { TipRun, thetaAt, tipRun } from "./tip";
import { feetDown, feetUp } from "./units";
import { Quat, Vec3, rotate, v3 } from "./vec";
import { Wire, makeWire } from "./wire";

/** How long a turned-away pinch's message stays up after measuring, s. */
const MESSAGE_S = 4;

export interface Pose {
  pos: Vec3;
  rot: Quat;
}

export interface Frame {
  phase: Phase;
  /** The one line on the card. Empty in carry mode. */
  prompt: string;
  /** Set only when the last pinch was refused or the fit looks off. */
  message: string;
  buttons: ButtonId[];
  markers: { bases: Vec3[]; baseCount: number; sights: Vec3[]; sightCount: number };
  wire: Wire;
  wireVersion: number;
  sleeveR: number;
  sigma: number;
  bands: Bands;
  bandsVersion: number;
  ladderCm: number;
  carrying: boolean;
  here: { band: Band; mUp: number; mTip: number; moveCm: number; measured: boolean; pos: Vec3 };
  hum: { gain: number; target: number; pitch: number; pos: Vec3 };
  tip: { active: boolean; t: number; theta: number; contacted: boolean; landed: boolean; run: TipRun | null };
  offscreenArrow: { visible: boolean; angle: number };
}

/** Half of the view cone used to decide the sleeve is out of sight (default). */
export const VIEW_HALF_DEG = 20;
/** How long the ghost ladder stays after it lands. */
const TIP_HOLD_S = 1.5;

export class ClearanceEngine {
  readonly frame: Frame;
  private readonly cfg: Config;
  private readonly session: MeasurementSession;
  private readonly verdict = makeVerdict();
  private readonly carryVerdict = makeVerdict();
  private readonly fwd = v3();
  private readonly right = v3();
  private readonly up = v3();
  private readonly near = v3();
  private more = false;
  private builtWire = -1;
  private builtL = -1;
  private textKey = NaN;
  /** How long the current card message has been up, s. */
  private msgT = 0;
  private textBand: Band = "GREEN";

  constructor(floorY: number, cfg: Config = defaultConfig()) {
    this.cfg = cfg;
    const wire = makeWire(cfg.polySamples);
    this.session = new MeasurementSession(cfg, wire, floorY);
    this.frame = {
      phase: "poleA",
      prompt: measurePrompt("poleA", 0),
      message: "",
      buttons: [],
      markers: {
        bases: this.session.bases.map((b) => b.point), baseCount: 0,
        sights: this.session.sightPoints, sightCount: 0,
      },
      wire,
      wireVersion: 0,
      sleeveR: 0,
      sigma: 0,
      bands: makeBands(),
      bandsVersion: 0,
      ladderCm: DEFAULT_LADDER_CM,
      carrying: false,
      here: { band: "GREEN", mUp: 0, mTip: 0, moveCm: 0, measured: false, pos: v3() },
      hum: { gain: 0, target: 0, pitch: 1, pos: v3() },
      tip: { active: false, t: 0, theta: 0, contacted: false, landed: false, run: null },
      offscreenArrow: { visible: false, angle: 0 },
    };
    this.refresh();
  }

  /** Moves the floor. Ignored once a pole has been marked. */
  setFloor(floorY: number): void {
    if (this.session.baseCount === 0) this.session.floorY = floorY;
  }

  pinch(ray: Ray, ground?: Vec3): boolean {
    if (this.frame.carrying) {
      this.setCarry(false);
      return false;
    }
    const ok = this.session.pinch(ray, ground);
    this.refresh();
    return ok;
  }

  undo(): void {
    this.session.undo();
    this.stopTip();
    if (this.session.phase !== "ready") this.frame.carrying = false;
    this.refresh();
  }

  setLadder(cm: number): void {
    if (LADDERS_CM.indexOf(cm) < 0) return;
    this.frame.ladderCm = cm;
    this.stopTip();
    this.refresh();
  }

  nextLadder(): void {
    const i = LADDERS_CM.indexOf(this.frame.ladderCm);
    this.setLadder(LADDERS_CM[(i + 1) % LADDERS_CM.length]);
  }

  setCarry(on: boolean): void {
    this.frame.carrying = on && this.session.phase === "ready";
    if (this.frame.carrying) this.stopTip();
    this.more = false;
    this.refresh();
  }

  /** Drops the ghost ladder from the wearer's floor point. */
  tip(): TipRun | null {
    const f = this.frame;
    if (f.phase !== "ready") return null;
    const t = f.tip;
    t.run = tipRun(f.wire, f.ladderCm, f.sleeveR, f.here.pos.x, f.here.pos.z);
    t.active = true;
    t.t = 0;
    t.theta = t.run.thetas[0];
    t.contacted = false;
    t.landed = false;
    this.more = false;
    this.refresh();
    return t.run;
  }

  press(id: ButtonId): void {
    // A button press answers whatever a stray pinch said. "One sighting looks off" stays until Undo.
    if (this.session.message !== MSG.off) this.session.message = "";
    if (id === "undo") this.undo();
    else if (id === "ladder") this.nextLadder();
    else if (id === "carry") this.setCarry(!this.frame.carrying);
    else if (id === "tip") this.tip();
    else {
      this.more = true;
      this.refresh();
    }
  }

  /** Runs every frame. Allocates nothing once the measurement is settled. */
  step(pose: Pose, dt: number): Frame {
    const f = this.frame;
    rotate(this.fwd, pose.rot, 0, 0, -1);
    rotate(this.right, pose.rot, 1, 0, 0);
    rotate(this.up, pose.rot, 0, 1, 0);
    f.here.pos.x = pose.pos.x;
    f.here.pos.y = this.session.floorY;
    f.here.pos.z = pose.pos.z;
    if (f.phase !== "ready") {
      this.quietHum(dt);
      f.offscreenArrow.visible = false;
      return f;
    }
    const L = f.ladderCm;
    const R = f.sleeveR;
    const v = classify(this.verdict, f.wire, L, R, pose.pos.x, pose.pos.z);
    f.here.band = v.band;
    f.here.mUp = v.mUp;
    f.here.mTip = v.mTip;
    f.here.measured = v.measured;
    f.here.moveCm = this.hint();
    this.updateHum(pose, dt);
    this.updateArrow(pose);
    this.updateTip(dt);
    this.expireMessage(dt);
    this.updateText();
    return f;
  }

  /** Sideways distance to the next band out. Closed form of moveHint, see DECISIONS D8. */
  private hint(): number {
    const v = this.verdict;
    if (v.band === "GREEN") return 0;
    const R = this.frame.sleeveR;
    const d = v.band === "RED" ? v.dUp : v.dTip;
    const limit = v.band === "RED" ? R : this.frame.ladderCm + R;
    const lat = Math.abs(v.lat);
    return Math.sqrt(Math.max(0, limit * limit - (d * d - lat * lat))) - lat;
  }

  /** Reference route for tests: the spec's bisection. */
  moveHintByBisection(): number {
    return moveHint(this.frame.wire, this.frame.ladderCm, this.frame.sleeveR, this.verdict);
  }

  private quietHum(dt: number): void {
    const h = this.frame.hum;
    h.target = 0;
    h.gain = smooth(h.gain, 0, dt);
    h.pitch = humPitch(h.gain);
  }

  private updateHum(pose: Pose, dt: number): void {
    const f = this.frame;
    if (!f.carrying) {
      this.quietHum(dt);
      return;
    }
    const flat = Math.sqrt(this.fwd.x * this.fwd.x + this.fwd.z * this.fwd.z);
    // Looking straight up or down leaves no level heading, so use the feet.
    const k = flat > 1e-3 ? this.cfg.carryFwdCm / flat : 0;
    const x = pose.pos.x + this.fwd.x * k;
    const z = pose.pos.z + this.fwd.z * k;
    const v = classify(this.carryVerdict, f.wire, f.ladderCm, f.sleeveR, x, z);
    f.hum.target = humGain(v.band, v.mUp, v.mTip);
    f.hum.gain = smooth(f.hum.gain, f.hum.target, dt);
    f.hum.pitch = humPitch(f.hum.gain);
    humPosition(f.hum.pos, f.wire, f.ladderCm, f.sleeveR, x, z);
  }

  private updateArrow(pose: Pose): void {
    const f = this.frame;
    const p = pose.pos;
    pointPolyline(f.wire.poly, f.wire.count, p.x, p.y, p.z, this.near);
    const x = this.near.x - p.x;
    const y = this.near.y - p.y;
    const z = this.near.z - p.z;
    const ahead = x * this.fwd.x + y * this.fwd.y + z * this.fwd.z;
    const side = x * this.right.x + y * this.right.y + z * this.right.z;
    const above = x * this.up.x + y * this.up.y + z * this.up.z;
    const off = Math.atan2(Math.sqrt(side * side + above * above), ahead);
    f.offscreenArrow.visible = f.here.band !== "GREEN" && off > (VIEW_HALF_DEG * Math.PI) / 180;
    f.offscreenArrow.angle = Math.atan2(above, side);
  }

  private updateTip(dt: number): void {
    const t = this.frame.tip;
    if (!t.active || !t.run) return;
    t.t += dt;
    t.theta = thetaAt(t.run, t.t);
    const c = t.run.contact;
    if (c && t.t >= c.t) {
      t.contacted = true;
      t.theta = c.theta;
    }
    const last = t.run.thetas.length - 1;
    const end = c ? c.t : last / 240;
    if (!c && t.t >= end) t.landed = true;
    if (t.t > end + TIP_HOLD_S) this.stopTip();
  }

  private stopTip(): void {
    this.frame.tip.active = false;
    this.frame.tip.run = null;
    this.frame.tip.contacted = false;
    this.frame.tip.landed = false;
  }

  /**
   * After measuring, a pinch that is turned away (too low, past the poles) shows why for
   * MESSAGE_S, then the band line comes back. Otherwise one stray pinch could hide
   * "Call your utility." until the next pinch.
   */
  private expireMessage(dt: number): void {
    const f = this.frame;
    if (f.message === "" || f.message === MSG.off) return;
    this.msgT += dt;
    if (this.msgT < MESSAGE_S) return;
    this.session.message = this.session.flagged ? MSG.off : "";
    f.message = this.session.message;
  }

  /** Text is rebuilt only when a shown digit changes. */
  private updateText(): void {
    const f = this.frame;
    const clear = Math.min(f.here.mUp, f.here.mTip);
    const green = f.here.band === "GREEN";
    const shown = green ? Math.floor(clear / 10 + 1e-9) : Math.ceil(f.here.moveCm / 10 - 1e-9);
    // A feet step can fall inside one 0.1 m step, so the feet are part of the key too.
    const ft = green ? feetDown(clear) : feetUp(f.here.moveCm);
    const key = (shown * 4096 + ft) * 2 + (f.here.measured ? 1 : 0);
    if (key === this.textKey && f.here.band === this.textBand) return;
    this.textKey = key;
    this.textBand = f.here.band;
    f.prompt = f.carrying ? "" : readyLine(
      f.ladderCm, f.here.band, f.here.measured, f.here.moveCm, clear, this.cfg.kSigma * f.sigma
    );
  }

  /** Runs on user actions only. */
  private refresh(): void {
    const f = this.frame;
    const s = this.session;
    f.phase = s.phase;
    f.message = s.message;
    this.msgT = 0;
    f.markers.baseCount = s.baseCount;
    f.markers.sightCount = s.sightCount;
    f.sleeveR = s.sleeveR;
    f.sigma = s.sigma;
    f.wireVersion = s.version;
    f.buttons = f.carrying ? [] : cardButtons(s.phase, s.baseCount > 0, s.flagged, this.more);
    this.textKey = NaN;
    if (s.phase !== "ready") {
      f.prompt = measurePrompt(s.phase, s.sightCount);
      return;
    }
    if (this.builtWire !== s.version || this.builtL !== f.ladderCm) {
      stripMeshes(f.bands, f.wire, f.ladderCm, f.sleeveR, this.cfg.stations);
      f.bandsVersion = f.bands.version;
      this.builtWire = s.version;
      this.builtL = f.ladderCm;
    }
    if (f.carrying) f.prompt = "";
  }
}
