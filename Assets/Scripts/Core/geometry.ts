import { Vec3 } from "./vec";

const EPS = 1e-9;

const pair = new Float64Array(6);

/** Closest approach of two segments. */
export function segSegDist(p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3): number {
  pair[0] = p2.x;
  pair[1] = p2.y;
  pair[2] = p2.z;
  pair[3] = q2.x;
  pair[4] = q2.y;
  pair[5] = q2.z;
  return segPolyline(pair, 2, p1.x, p1.y, p1.z, q1.x, q1.y, q1.z);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Nearest point on a polyline (flat xyz array) to p. Returns the distance. */
export function pointPolyline(
  poly: Float64Array, count: number, px: number, py: number, pz: number, out?: Vec3
): number {
  let best = Infinity, bx = 0, by = 0, bz = 0;
  for (let i = 0; i + 1 < count; i++) {
    const k = i * 3;
    const ax = poly[k], ay = poly[k + 1], az = poly[k + 2];
    const dx = poly[k + 3] - ax, dy = poly[k + 4] - ay, dz = poly[k + 5] - az;
    const len2 = dx * dx + dy * dy + dz * dz;
    const t = len2 > EPS ? clamp01(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / len2) : 0;
    const x = ax + t * dx, y = ay + t * dy, z = az + t * dz;
    const d = (px - x) * (px - x) + (py - y) * (py - y) + (pz - z) * (pz - z);
    if (d < best) {
      best = d;
      bx = x;
      by = y;
      bz = z;
    }
  }
  if (out) {
    out.x = bx;
    out.y = by;
    out.z = bz;
  }
  return Math.sqrt(best);
}

/**
 * Nearest point on a polyline to the segment p-q. Returns the distance.
 * The segment-to-segment maths sits inside the loop on purpose: passing 12 numbers to a
 * function for each piece makes the JavaScript engine allocate memory every frame.
 */
export function segPolyline(
  poly: Float64Array, count: number,
  px: number, py: number, pz: number, qx: number, qy: number, qz: number, out?: Vec3
): number {
  let best = Infinity, bi = 0, bt = 0;
  const d1x = qx - px, d1y = qy - py, d1z = qz - pz;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  for (let i = 0; i + 1 < count; i++) {
    const k = i * 3;
    const cx = poly[k], cy = poly[k + 1], cz = poly[k + 2];
    const d2x = poly[k + 3] - cx, d2y = poly[k + 4] - cy, d2z = poly[k + 5] - cz;
    const rx = px - cx, ry = py - cy, rz = pz - cz;
    const e = d2x * d2x + d2y * d2y + d2z * d2z;
    const f = d2x * rx + d2y * ry + d2z * rz;
    let s = 0, t = 0;
    if (a <= EPS) {
      if (e > EPS) t = clamp01(f / e);
    } else {
      const c = d1x * rx + d1y * ry + d1z * rz;
      if (e <= EPS) {
        s = clamp01(-c / a);
      } else {
        const b = d1x * d2x + d1y * d2y + d1z * d2z;
        const denom = a * e - b * b;
        s = denom > EPS * a * e ? clamp01((b * f - c * e) / denom) : 0;
        t = (b * s + f) / e;
        if (t < 0) {
          t = 0;
          s = clamp01(-c / a);
        } else if (t > 1) {
          t = 1;
          s = clamp01((b - c) / a);
        }
      }
    }
    const x = rx + s * d1x - t * d2x;
    const y = ry + s * d1y - t * d2y;
    const z = rz + s * d1z - t * d2z;
    const d = x * x + y * y + z * z;
    if (d < best) {
      best = d;
      bi = k;
      bt = t;
    }
  }
  if (out) {
    out.x = poly[bi] + bt * (poly[bi + 3] - poly[bi]);
    out.y = poly[bi + 1] + bt * (poly[bi + 4] - poly[bi + 1]);
    out.z = poly[bi + 2] + bt * (poly[bi + 5] - poly[bi + 2]);
  }
  return Math.sqrt(best);
}
