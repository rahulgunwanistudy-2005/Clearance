import { fromSpan } from "./span";
import { v3 } from "./vec";
import { Wire } from "./wire";

/** Distance past each pole over which the bands fade to nothing. */
export const FADE_CM = 400;
const FADE_STEPS = 4;
const EDGE_HALF_CM = 1;
const DASH_ON_CM = 60;
const DASH_OFF_CM = 40;

export interface Strip {
  /** xyz triples. */
  pos: number[];
  /** One value per vertex: 1 between the poles, falling to 0 at the fade end. */
  alpha: number[];
  idx: number[];
}

export interface Bands {
  stations: number[];
  wRed: number[];
  wAmber: number[];
  red: Strip;
  amber: Strip;
  redEdge: Strip;
  amberEdge: Strip;
  greenEdge: Strip;
  version: number;
}

export interface Widths {
  red: number;
  amber: number;
}

function strip(): Strip {
  return { pos: [], alpha: [], idx: [] };
}

export function makeBands(): Bands {
  return {
    stations: [], wRed: [], wAmber: [],
    red: strip(), amber: strip(), redEdge: strip(), amberEdge: strip(), greenEdge: strip(),
    version: 0,
  };
}

/**
 * Half-widths of both bands at station s.
 *
 * The wire lies in the span plane, so a distance to it splits into an in-plane part
 * (found once here) and the sideways part lat: d^2 = lat^2 + inPlane^2. Solving
 * d = limit gives the width exactly, with no bisection. The classifier does not use
 * this route, so the parity test compares two independent calculations.
 */
export function stationWidths(out: Widths, w: Wire, L: number, R: number, s: number): Widths {
  let tip2 = Infinity;
  let up2 = Infinity;
  const n = w.count;
  const S = w.frame.S;
  let s1 = 0;
  let y1 = evalAt(w, 0);
  for (let i = 1; i < n; i++) {
    const s2 = (S * i) / (n - 1);
    const y2 = evalAt(w, i);
    const ds = s2 - s1;
    const dy = y2 - y1;
    const len2 = ds * ds + dy * dy;
    // Nearest point of this piece to the foot (s, 0).
    let t = len2 > 0 ? ((s - s1) * ds - y1 * dy) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const fx = s1 + t * ds - s;
    const fy = y1 + t * dy;
    tip2 = Math.min(tip2, fx * fx + fy * fy);
    up2 = Math.min(up2, uprightSq(s, L, s1, y1, s2, y2));
    s1 = s2;
    y1 = y2;
  }
  const a2 = (L + R) * (L + R) - tip2;
  const r2 = R * R - up2;
  out.amber = a2 > 0 ? Math.sqrt(a2) : 0;
  out.red = r2 > 0 ? Math.sqrt(r2) : 0;
  return out;
}

function evalAt(w: Wire, i: number): number {
  return w.poly[i * 3 + 1] - w.frame.floorY;
}

/** In-plane squared distance from the upright ladder (s, 0..L) to a wire piece. */
function uprightSq(s: number, L: number, s1: number, y1: number, s2: number, y2: number): number {
  const lo = Math.min(s1, s2);
  const hi = Math.max(s1, s2);
  if (s >= lo && s <= hi && hi > lo) {
    const y = y1 + ((s - s1) / (s2 - s1)) * (y2 - y1);
    if (y >= 0 && y <= L) return 0;
  }
  // Otherwise the closest pair includes an end of the ladder or an end of the piece.
  let best = ptSegSq(s, 0, s1, y1, s2, y2);
  best = Math.min(best, ptSegSq(s, L, s1, y1, s2, y2));
  best = Math.min(best, ptSegSq(s1, y1, s, 0, s, L));
  return Math.min(best, ptSegSq(s2, y2, s, 0, s, L));
}

function ptSegSq(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
}

const wOut: Widths = { red: 0, amber: 0 };

/** Fills the station list and widths. */
export function bandWidths(b: Bands, w: Wire, L: number, R: number, count: number): void {
  const S = w.frame.S;
  const st = b.stations;
  st.length = 0;
  for (let i = FADE_STEPS; i >= 1; i--) st.push((-FADE_CM * i) / FADE_STEPS);
  for (let k = 0; k < count; k++) st.push((S * k) / (count - 1));
  for (let i = 1; i <= FADE_STEPS; i++) st.push(S + (FADE_CM * i) / FADE_STEPS);
  addCuspStations(st, w, L, R);
  b.wRed.length = 0;
  b.wAmber.length = 0;
  for (const s of st) {
    stationWidths(wOut, w, L, R, s);
    b.wRed.push(wOut.red);
    b.wAmber.push(wOut.amber);
  }
}

/**
 * Where a band closes to nothing its edge turns vertical, and straight pieces between
 * far-apart stations cut the corner. Add a few stations packed against that point.
 */
function addCuspStations(st: number[], w: Wire, L: number, R: number): void {
  const extra: number[] = [];
  for (let i = 0; i + 1 < st.length; i++) {
    for (let pass = 0; pass < 2; pass++) {
      const width = (s: number): number => {
        stationWidths(wOut, w, L, R, s);
        return pass === 0 ? wOut.red : wOut.amber;
      };
      const a = width(st[i]);
      const c = width(st[i + 1]);
      if (a > 0 === c > 0) continue;
      let inside = a > 0 ? st[i] : st[i + 1];
      let outside = a > 0 ? st[i + 1] : st[i];
      const open = inside;
      for (let k = 0; k < 24; k++) {
        const mid = (inside + outside) / 2;
        if (width(mid) > 0) inside = mid;
        else outside = mid;
      }
      extra.push(outside);
      for (const f of [0.004, 0.02, 0.06, 0.14, 0.3, 0.6]) extra.push(inside + (open - inside) * f);
    }
  }
  if (extra.length === 0) return;
  for (const s of extra) st.push(s);
  st.sort((p, q) => p - q);
}

const P = v3();

function vert(m: Strip, w: Wire, s: number, lat: number, lift: number): void {
  fromSpan(P, w.frame, s, lift, lat);
  m.pos.push(P.x, P.y, P.z);
  const S = w.frame.S;
  const past = s < 0 ? -s : s > S ? s - S : 0;
  m.alpha.push(Math.max(0, 1 - past / FADE_CM));
}

function quad(
  m: Strip, w: Wire, s1: number, a1: number, b1: number, s2: number, a2: number, b2: number, lift: number
): void {
  const k = m.pos.length / 3;
  vert(m, w, s1, a1, lift);
  vert(m, w, s1, b1, lift);
  vert(m, w, s2, a2, lift);
  vert(m, w, s2, b2, lift);
  m.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
}

function clear(m: Strip): void {
  m.pos.length = 0;
  m.alpha.length = 0;
  m.idx.length = 0;
}

/** Rebuilds every band mesh. Call only when the wire, L or R changed. */
export function stripMeshes(b: Bands, w: Wire, L: number, R: number, count: number, lift = 1): Bands {
  bandWidths(b, w, L, R, count);
  clear(b.red);
  clear(b.amber);
  clear(b.redEdge);
  clear(b.amberEdge);
  clear(b.greenEdge);
  let dash = 0;
  for (let i = 0; i + 1 < b.stations.length; i++) {
    const s1 = b.stations[i];
    const s2 = b.stations[i + 1];
    const r1 = b.wRed[i];
    const r2 = b.wRed[i + 1];
    const a1 = b.wAmber[i];
    const a2 = b.wAmber[i + 1];
    if (r1 > 0 || r2 > 0) {
      quad(b.red, w, s1, -r1, r1, s2, -r2, r2, lift);
      for (let side = -1; side <= 1; side += 2) edge(b.redEdge, w, s1, side * r1, s2, side * r2, lift);
    }
    if (a1 > r1 || a2 > r2) {
      for (let side = -1; side <= 1; side += 2) {
        quad(b.amber, w, s1, side * r1, side * a1, s2, side * r2, side * a2, lift);
        edge(b.greenEdge, w, s1, side * (a1 + 6), s2, side * (a2 + 6), lift);
      }
      dash = dashed(b.amberEdge, w, s1, a1, s2, a2, lift, dash);
    }
  }
  b.version++;
  return b;
}

function edge(m: Strip, w: Wire, s1: number, l1: number, s2: number, l2: number, lift: number): void {
  const ds = s2 - s1;
  const dl = l2 - l1;
  const len = Math.sqrt(ds * ds + dl * dl) || 1;
  const os = (-dl / len) * EDGE_HALF_CM;
  const ol = (ds / len) * EDGE_HALF_CM;
  const k = m.pos.length / 3;
  vert(m, w, s1 - os, l1 - ol, lift);
  vert(m, w, s1 + os, l1 + ol, lift);
  vert(m, w, s2 - os, l2 - ol, lift);
  vert(m, w, s2 + os, l2 + ol, lift);
  m.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
}

/** Draws dashes along one station gap on both sides and returns the running length. */
function dashed(
  m: Strip, w: Wire, s1: number, l1: number, s2: number, l2: number, lift: number, start: number
): number {
  const len = Math.sqrt((s2 - s1) * (s2 - s1) + (l2 - l1) * (l2 - l1));
  if (len < 1e-6) return start;
  const period = DASH_ON_CM + DASH_OFF_CM;
  let d = 0;
  while (d < len) {
    const inPeriod = (start + d) % period;
    const on = inPeriod < DASH_ON_CM;
    const run = Math.min(len - d, (on ? DASH_ON_CM : period) - inPeriod);
    if (on) {
      const f1 = d / len;
      const f2 = (d + run) / len;
      for (let side = -1; side <= 1; side += 2) {
        edge(
          m, w,
          s1 + (s2 - s1) * f1, side * (l1 + (l2 - l1) * f1),
          s1 + (s2 - s1) * f2, side * (l1 + (l2 - l1) * f2), lift
        );
      }
    }
    d += Math.max(run, 1e-6);
  }
  return (start + len) % period;
}
