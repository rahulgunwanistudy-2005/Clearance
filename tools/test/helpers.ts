import { evalCatenary } from "../../Assets/Scripts/Core/catenary";
import { ClearanceEngine, Pose } from "../../Assets/Scripts/Core/engine";
import { Ray } from "../../Assets/Scripts/Core/rays";
import { setSpan } from "../../Assets/Scripts/Core/span";
import { Quat, Vec3, normalize, v3 } from "../../Assets/Scripts/Core/vec";
import { Wire, makeWire, sampleWire } from "../../Assets/Scripts/Core/wire";

/** A straight level wire at height h along the x axis, centred on x = 0. */
export function flatWire(h: number, S = 6000): Wire {
  const w = makeWire(64);
  setSpan(w.frame, v3(-S / 2, 0, 0), v3(S / 2, 0, 0), 0);
  w.cat.s0 = S / 2;
  w.cat.a = 1e12;
  w.cat.c = h;
  return sampleWire(w);
}

export function sagWire(S = 3500, low = 690, a = 1800): Wire {
  const w = makeWire(64);
  setSpan(w.frame, v3(-S / 2, 0, 0), v3(S / 2, 0, 0), 0);
  w.cat.a = a;
  w.cat.s0 = S / 2;
  w.cat.c = low;
  return sampleWire(w);
}

export function rayTo(from: Vec3, to: Vec3): Ray {
  return { o: from, d: normalize(v3(to.x - from.x, to.y - from.y, to.z - from.z)) };
}

/** Camera rotation that looks from one point at another (identity looks down -Z). */
export function lookAt(from: Vec3, to: Vec3): Quat {
  const d = normalize(v3(to.x - from.x, to.y - from.y, to.z - from.z));
  const yaw = Math.atan2(-d.x, -d.z);
  const pitch = Math.asin(Math.max(-1, Math.min(1, d.y)));
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2);
  const cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2);
  return { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp };
}

/**
 * The true wire, known only to the tests. The engine sees nothing but rays.
 * Poles at A and B; the wire hangs in the plane between them.
 */
export class TrueWire {
  constructor(
    public A = v3(-1750, 0, -400), public B = v3(1750, 0, -400),
    public low = 690, public a = 1800
  ) {}
  get S(): number {
    return Math.hypot(this.B.x - this.A.x, this.B.z - this.A.z);
  }
  at(s: number): Vec3 {
    const y = evalCatenary(
      { a: this.a, s0: this.S / 2, c: this.low, rms: 0, iterations: 0, straight: false }, s
    );
    const f = s / this.S;
    return v3(this.A.x + (this.B.x - this.A.x) * f, y, this.A.z + (this.B.z - this.A.z) * f);
  }
}

export const EYE = 160;

/** Two pole bases from 4 m away, then sightings near each pole and in the middle. */
export function measure(
  eng: ClearanceEngine, w: TrueWire, at = [0.1, 0.5, 0.9], side = 600,
  jitter: (r: Ray) => Ray = (r) => r
): void {
  for (const p of [w.A, w.B]) {
    eng.pinch(jitter(rayTo(v3(p.x + (p.x < 0 ? 70 : -70), EYE, p.z + 394), p)));
  }
  for (const f of at) {
    const t = w.at(w.S * f);
    eng.pinch(jitter(rayTo(v3(t.x, EYE, t.z + side), t)));
  }
}

export function stand(x: number, z: number, rot: Quat = { x: 0, y: 0, z: 0, w: 1 }): Pose {
  return { pos: v3(x, EYE, z), rot };
}
