import { Band } from "./clearance";
import { pointPolyline } from "./geometry";
import { Vec3, set } from "./vec";
import { Wire } from "./wire";

export function humGain(band: Band, mUp: number, mTip: number): number {
  if (band === "GREEN" && mTip > 200) return 0;
  const k = 1 - mUp / 400;
  const c = k < 0 ? 0 : k > 1 ? 1 : k;
  const g = c * c;
  return band === "AMBER" ? Math.max(0.15, g) : g;
}

export function humPitch(gain: number): number {
  return 1 + 0.5 * gain;
}

/** The point on the sleeve nearest the tip of an upright ladder at (x, z). */
export function humPosition(out: Vec3, w: Wire, L: number, R: number, x: number, z: number): Vec3 {
  const ty = w.frame.floorY + L;
  const d = pointPolyline(w.poly, w.count, x, ty, z, out);
  if (d < 1e-6) return set(out, out.x, out.y - R, out.z);
  const k = R / d;
  return set(out, out.x + (x - out.x) * k, out.y + (ty - out.y) * k, out.z + (z - out.z) * k);
}

/** One smoothing step. tau is 150 ms, per the build prompt. */
export function smooth(current: number, target: number, dt: number, tau = 0.15): number {
  return current + (target - current) * (1 - Math.exp(-dt / tau));
}
