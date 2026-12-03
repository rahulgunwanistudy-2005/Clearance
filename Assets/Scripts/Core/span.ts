import { Vec3, v3 } from "./vec";

/** The upright plane through both pole bases. s runs along it, lat across it. */
export interface SpanFrame {
  A: Vec3;
  u: Vec3;
  n: Vec3;
  S: number;
  floorY: number;
}

export function makeSpan(): SpanFrame {
  return { A: v3(), u: v3(1, 0, 0), n: v3(0, 0, 1), S: 0, floorY: 0 };
}

export function setSpan(f: SpanFrame, A: Vec3, B: Vec3, floorY: number): SpanFrame {
  const dx = B.x - A.x;
  const dz = B.z - A.z;
  const S = Math.sqrt(dx * dx + dz * dz);
  f.A.x = A.x;
  f.A.y = floorY;
  f.A.z = A.z;
  f.S = S;
  f.floorY = floorY;
  f.u.x = S > 0 ? dx / S : 1;
  f.u.y = 0;
  f.u.z = S > 0 ? dz / S : 0;
  f.n.x = -f.u.z;
  f.n.y = 0;
  f.n.z = f.u.x;
  return f;
}

export function sOf(f: SpanFrame, x: number, z: number): number {
  return (x - f.A.x) * f.u.x + (z - f.A.z) * f.u.z;
}

export function latOf(f: SpanFrame, x: number, z: number): number {
  return (x - f.A.x) * f.n.x + (z - f.A.z) * f.n.z;
}

/** World point for span coordinates. y is height above the floor. */
export function fromSpan(out: Vec3, f: SpanFrame, s: number, y: number, lat: number): Vec3 {
  out.x = f.A.x + f.u.x * s + f.n.x * lat;
  out.y = f.floorY + y;
  out.z = f.A.z + f.u.z * s + f.n.z * lat;
  return out;
}
