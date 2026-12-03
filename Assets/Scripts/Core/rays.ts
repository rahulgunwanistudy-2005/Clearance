import { Vec3, cross, dot, normalize, set, v3 } from "./vec";

export interface Ray {
  o: Vec3;
  d: Vec3;
}

/** Distance along the ray to the floor, or NaN when the ray does not go down. */
export function rayFloor(ray: Ray, floorY: number): number {
  if (ray.d.y >= 0) return NaN;
  const t = (floorY - ray.o.y) / ray.d.y;
  return t > 0 ? t : NaN;
}

/** Distance along the ray to the plane through p with unit normal n, or NaN. */
export function rayPlane(ray: Ray, p: Vec3, n: Vec3): number {
  const denom = dot(ray.d, n);
  if (Math.abs(denom) < 1e-12) return NaN;
  const t = -((ray.o.x - p.x) * n.x + (ray.o.y - p.y) * n.y + (ray.o.z - p.z) * n.z) / denom;
  return t > 0 ? t : NaN;
}

const ax1 = v3();
const ax2 = v3();

/** Turns a unit direction by two small angles (radians) on perpendicular axes. */
export function perturbDir(out: Vec3, d: Vec3, e1: number, e2: number): Vec3 {
  if (Math.abs(d.y) < 0.99) set(ax1, d.z, 0, -d.x);
  else set(ax1, 1, 0, 0);
  // ax1 is made exactly perpendicular to d before use.
  const k = dot(ax1, d);
  set(ax1, ax1.x - k * d.x, ax1.y - k * d.y, ax1.z - k * d.z);
  normalize(ax1);
  cross(ax2, d, ax1);
  const t1 = Math.tan(e1);
  const t2 = Math.tan(e2);
  set(
    out,
    d.x + t1 * ax1.x + t2 * ax2.x,
    d.y + t1 * ax1.y + t2 * ax2.y,
    d.z + t1 * ax1.z + t2 * ax2.z
  );
  return normalize(out);
}
