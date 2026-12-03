import { Vec3 } from "./vec";

const EPS = 1e-9;

/** Closest approach of two segments. Returns the distance; st receives both parameters. */
export function segSegDist(
  p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3, st?: { s: number; t: number }
): number {
  return Math.sqrt(
    segSegSq(
      p1.x, p1.y, p1.z, q1.x, q1.y, q1.z,
      p2.x, p2.y, p2.z, q2.x, q2.y, q2.z, st
    )
  );
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function segSegSq(
  ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number, dx: number, dy: number, dz: number,
  st?: { s: number; t: number }
): number {
  const d1x = bx - ax, d1y = by - ay, d1z = bz - az;
  const d2x = dx - cx, d2y = dy - cy, d2z = dz - cz;
  const rx = ax - cx, ry = ay - cy, rz = az - cz;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s = 0, t = 0;
  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    t = clamp01(f / e);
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
  if (st) {
    st.s = s;
    st.t = t;
  }
  const x = rx + s * d1x - t * d2x;
  const y = ry + s * d1y - t * d2y;
  const z = rz + s * d1z - t * d2z;
  return x * x + y * y + z * z;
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

const scratch = { s: 0, t: 0 };

/** Nearest point on a polyline to the segment p-q. Returns the distance. */
export function segPolyline(
  poly: Float64Array, count: number,
  px: number, py: number, pz: number, qx: number, qy: number, qz: number, out?: Vec3
): number {
  let best = Infinity, bi = 0, bt = 0;
  for (let i = 0; i + 1 < count; i++) {
    const k = i * 3;
    const d = segSegSq(
      px, py, pz, qx, qy, qz,
      poly[k], poly[k + 1], poly[k + 2], poly[k + 3], poly[k + 4], poly[k + 5], scratch
    );
    if (d < best) {
      best = d;
      bi = k;
      bt = scratch.t;
    }
  }
  if (out) {
    out.x = poly[bi] + bt * (poly[bi + 3] - poly[bi]);
    out.y = poly[bi + 1] + bt * (poly[bi + 4] - poly[bi + 1]);
    out.z = poly[bi + 2] + bt * (poly[bi + 5] - poly[bi + 2]);
  }
  return Math.sqrt(best);
}
