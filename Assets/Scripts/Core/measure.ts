import { Catenary, fitCatenary } from "./catenary";
import { Config, MAX_SIGHTINGS, MIN_SIGHTINGS } from "./constants";
import { Ray, rayFloor, rayPlane } from "./rays";
import { SpanFrame, fromSpan, sOf, setSpan } from "./span";
import { BaseObs, minCurveA, monteCarloSigma } from "./uncertainty";
import { Vec3, copy, dot, v3 } from "./vec";
import { Wire, sampleWire } from "./wire";

export type Phase = "poleA" | "poleB" | "measuring" | "ready";

export const MSG = {
  lookLower: "Look lower, at the foot of the pole",
  tooFar: "Too far away. Walk closer to the pole",
  polesClose: "Those poles are too close together. Pick the other pole",
  graze: "Step to the side of the line",
  behind: "Turn to face the line",
  tooLow: "Too low to be the wire. Look up at the wire",
  tooHigh: "Too high to be the wire. Look at the wire",
  pastPoles: "Look at the wire between the poles",
  full: "That is enough sightings",
  off: "One sighting looks off. Undo it.",
  unsure: "Aim was too unsteady to measure. Undo and try again",
} as const;

export class MeasurementSession {
  phase: Phase = "poleA";
  message = "";
  flagged = false;
  sigma = 0;
  sleeveR = 0;
  /** Goes up every time the measured wire changes. */
  version = 0;
  baseCount = 0;
  sightCount = 0;
  readonly bases: BaseObs[] = [];
  readonly sights: Ray[] = [];
  readonly sightPoints: Vec3[] = [];
  private readonly s = new Float64Array(MAX_SIGHTINGS);
  private readonly y = new Float64Array(MAX_SIGHTINGS);

  constructor(private readonly cfg: Config, readonly wire: Wire, public floorY: number) {
    for (let i = 0; i < 2; i++) this.bases.push({ ray: { o: v3(), d: v3() }, point: v3() });
    for (let i = 0; i < MAX_SIGHTINGS; i++) {
      this.sights.push({ o: v3(), d: v3() });
      this.sightPoints.push(v3());
    }
  }

  /** One pinch. ground is a World Query hit, used in place of the floor plane. */
  pinch(ray: Ray, ground?: Vec3): boolean {
    this.message = "";
    const ok = this.baseCount < 2 ? this.pinchBase(ray, ground) : this.pinchWire(ray);
    this.updatePhase();
    return ok;
  }

  undo(): void {
    this.message = "";
    if (this.sightCount > 0) {
      this.sightCount--;
      if (this.sightCount >= MIN_SIGHTINGS) this.fit();
      else this.flagged = false;
    } else if (this.baseCount > 0) {
      this.baseCount--;
    }
    this.updatePhase();
  }

  private reject(msg: string): boolean {
    this.message = msg;
    return false;
  }

  private pinchBase(ray: Ray, ground?: Vec3): boolean {
    if (ray.d.y > -Math.sin(rad(this.cfg.baseMinDownDeg))) return this.reject(MSG.lookLower);
    const t = rayFloor(ray, this.floorY);
    if (!(t <= this.cfg.baseMaxRangeCm)) return this.reject(MSG.tooFar);
    const x = ground ? ground.x : ray.o.x + t * ray.d.x;
    const z = ground ? ground.z : ray.o.z + t * ray.d.z;
    if (this.baseCount === 1) {
      const a = this.bases[0].point;
      const dx = x - a.x;
      const dz = z - a.z;
      if (Math.sqrt(dx * dx + dz * dz) < this.cfg.minBaselineCm) return this.reject(MSG.polesClose);
    }
    const b = this.bases[this.baseCount++];
    copy(b.ray.o, ray.o);
    copy(b.ray.d, ray.d);
    b.point.x = x;
    b.point.y = this.floorY;
    b.point.z = z;
    if (this.baseCount === 2) {
      setSpan(this.wire.frame, this.bases[0].point, this.bases[1].point, this.floorY);
    }
    return true;
  }

  private pinchWire(ray: Ray): boolean {
    const f: SpanFrame = this.wire.frame;
    if (this.sightCount >= MAX_SIGHTINGS) return this.reject(MSG.full);
    if (Math.abs(dot(ray.d, f.n)) < Math.sin(rad(this.cfg.minGrazeDeg))) return this.reject(MSG.graze);
    const t = rayPlane(ray, f.A, f.n);
    if (!(t > 0)) return this.reject(MSG.behind);
    const s = sOf(f, ray.o.x + t * ray.d.x, ray.o.z + t * ray.d.z);
    const y = ray.o.y + t * ray.d.y - this.floorY;
    if (!(y >= this.cfg.wireMinY)) return this.reject(MSG.tooLow);
    if (y > this.cfg.wireMaxY) return this.reject(MSG.tooHigh);
    const over = this.cfg.spanOverhang * f.S;
    if (s < -over || s > f.S + over) return this.reject(MSG.pastPoles);
    const i = this.sightCount++;
    copy(this.sights[i].o, ray.o);
    copy(this.sights[i].d, ray.d);
    fromSpan(this.sightPoints[i], f, s, y, 0);
    this.s[i] = s;
    this.y[i] = y;
    if (this.sightCount >= MIN_SIGHTINGS) this.fit();
    return true;
  }

  private fit(): void {
    const w = this.wire;
    const cat: Catenary = fitCatenary(w.cat, this.s, this.y, this.sightCount, minCurveA(w.frame.S));
    sampleWire(w);
    this.flagged = cat.rms > this.cfg.rmsFlagCm;
    const mc = monteCarloSigma(this.bases, this.sights, this.sightCount, this.floorY, this.cfg);
    this.sigma = mc.sigma;
    this.sleeveR = this.cfg.ruleCm + this.cfg.kSigma * mc.sigma + this.cfg.sagAllowCm;
    this.version++;
  }

  private updatePhase(): void {
    this.phase =
      this.baseCount === 0 ? "poleA"
        : this.baseCount === 1 ? "poleB"
          : this.sightCount < MIN_SIGHTINGS ? "measuring"
            : "ready";
    if (this.phase === "ready" && !isFinite(this.sigma)) {
      // No usable error bar, so no sleeve and no bands.
      this.phase = "measuring";
      this.message = MSG.unsure;
    } else if (this.phase === "ready" && this.flagged && this.message === "") {
      this.message = MSG.off;
    }
  }
}

function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}
