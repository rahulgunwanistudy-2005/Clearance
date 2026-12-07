import { evalCatenary } from "./catenary";
import { Wire } from "./wire";

export const RING_GAP_CM = 150;
export const RING_SIDES = 32;
/** Keeps a very long span under the 65,535 vertices a 16-bit mesh can hold. */
export const MAX_RINGS = 400;
const HAIRLINE_STEPS = 48;

export interface SleeveMesh {
  pos: number[];
  /** Triangles in order from the first pole to the second, so a draw-in can append them. */
  ringIdx: number[];
  hairIdx: number[];
  rings: number;
  /** Index count of one ring. */
  perRing: number;
}

/** Vertices and indices in one ring. */
export const RING_VERTS = RING_SIDES * 3;
export const RING_INDICES = RING_SIDES * 18;

/** Cosine and sine of each ring side's angle; the same for every ring. */
const SIDE_COS: number[] = [];
const SIDE_SIN: number[] = [];
for (let i = 0; i < RING_SIDES; i++) {
  SIDE_COS.push(Math.cos((2 * Math.PI * i) / RING_SIDES));
  SIDE_SIN.push(Math.sin((2 * Math.PI * i) / RING_SIDES));
}

/** How many rings a wire gets: one every RING_GAP_CM, at most MAX_RINGS. */
export function ringCount(w: Wire): number {
  return Math.min(MAX_RINGS, Math.max(2, Math.floor(w.frame.S / RING_GAP_CM) + 1));
}

// The station being written: the wire's slope there (so a ring stands square to it) and its
// point. Kept in module scope so each vertex is a few multiplies: Lens Studio's JavaScript
// engine pays for every call and property read (PERF scenario).
let ct = 1, st = 0, bx = 0, by = 0, bz = 0, ux = 1, uz = 0, nx = 0, nz = 1;

function station(w: Wire, s: number): void {
  const f = w.frame;
  const t = Math.atan(Math.sinh((s - w.cat.s0) / w.cat.a));
  ct = Math.cos(t);
  st = Math.sin(t);
  ux = f.u.x;
  uz = f.u.z;
  nx = f.n.x;
  nz = f.n.z;
  bx = f.A.x + ux * s;
  by = f.floorY + evalCatenary(w.cat, s);
  bz = f.A.z + uz * s;
}

function put(out: number[], p: number, along: number, c: number, sn: number, r: number): void {
  const side = r * c;
  const upn = r * sn;
  const ds = along * ct - upn * st;
  out[p] = bx + ux * ds + nx * side;
  out[p + 1] = by + along * st + upn * ct;
  out[p + 2] = bz + uz * ds + nz * side;
}

/**
 * Writes ring k of `rings` (RING_VERTS points, xyz) into out from index o. A three-sided thread
 * at each of RING_SIDES angles shows from every direction, unlike a flat ribbon.
 */
export function ringVerts(out: number[], o: number, w: Wire, R: number, k: number, rings: number, thickness = 2): void {
  station(w, (w.frame.S * k) / (rings - 1));
  let p = o;
  for (let i = 0; i < RING_SIDES; i++) {
    put(out, p, -thickness / 2, SIDE_COS[i], SIDE_SIN[i], R);
    put(out, p + 3, thickness / 2, SIDE_COS[i], SIDE_SIN[i], R);
    put(out, p + 6, 0, SIDE_COS[i], SIDE_SIN[i], R + thickness);
    p += 9;
  }
}

/** Writes the RING_INDICES triangle indices of one ring whose first vertex is base. */
export function ringIndices(out: number[], o: number, base: number): void {
  let q = o;
  for (let i = 0; i < RING_SIDES; i++) {
    const a = base + i * 3;
    const b = base + ((i + 1) % RING_SIDES) * 3;
    for (let e = 0; e < 3; e++) {
      const e2 = (e + 1) % 3;
      out[q++] = a + e;
      out[q++] = b + e;
      out[q++] = a + e2;
      out[q++] = b + e;
      out[q++] = b + e2;
      out[q++] = a + e2;
    }
  }
}

/** The 4 long hairlines along the sleeve, as their own small mesh. */
export function hairlines(w: Wire, R: number, thickness = 2): { pos: number[]; idx: number[] } {
  const pos = new Array<number>(4 * (HAIRLINE_STEPS + 1) * 2 * 3);
  const idx = new Array<number>(4 * HAIRLINE_STEPS * 6);
  let p = 0;
  let q = 0;
  const half = thickness / 2 / R;
  for (let h = 0; h < 4; h++) {
    const ang = (Math.PI / 2) * h + Math.PI / 4;
    const base = p / 3;
    const c0 = Math.cos(ang - half), s0 = Math.sin(ang - half);
    const c1 = Math.cos(ang + half), s1 = Math.sin(ang + half);
    for (let k = 0; k <= HAIRLINE_STEPS; k++) {
      station(w, (w.frame.S * k) / HAIRLINE_STEPS);
      put(pos, p, 0, c0, s0, R);
      put(pos, p + 3, 0, c1, s1, R);
      p += 6;
      if (k < HAIRLINE_STEPS) {
        const a = base + k * 2;
        idx[q++] = a;
        idx[q++] = a + 1;
        idx[q++] = a + 2;
        idx[q++] = a + 1;
        idx[q++] = a + 3;
        idx[q++] = a + 2;
      }
    }
  }
  return { pos, idx };
}

/**
 * Thin rings round the wire at radius R, plus 4 long hairlines, as one mesh. No solid tube.
 * The Lens builds the rings one at a time during the draw-in instead (ringVerts, ringIndices),
 * so the frame the sleeve appears does not build all of them at once.
 */
export function sleeveMesh(w: Wire, R: number, thickness = 2): SleeveMesh {
  const rings = ringCount(w);
  const hair = hairlines(w, R, thickness);
  const ringPts = rings * RING_VERTS;
  const pos = new Array<number>(ringPts * 3 + hair.pos.length);
  const ringIdx = new Array<number>(rings * RING_INDICES);
  for (let k = 0; k < rings; k++) {
    ringVerts(pos, k * RING_VERTS * 3, w, R, k, rings, thickness);
    ringIndices(ringIdx, k * RING_INDICES, k * RING_VERTS);
  }
  for (let i = 0; i < hair.pos.length; i++) pos[ringPts * 3 + i] = hair.pos[i];
  const hairIdx = hair.idx.map((v) => v + ringPts);
  return { pos, ringIdx, hairIdx, rings, perRing: RING_INDICES };
}
