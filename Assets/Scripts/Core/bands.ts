import { Wire } from "./wire";

/** Distance past each pole over which the bands fade to nothing. */
export const FADE_CM = 400;
const FADE_STEPS = 4;
const EDGE_HALF_CM = 1;
const DASH_ON_CM = 60;
const DASH_OFF_CM = 40;

/**
 * One mesh's data. The arrays keep their storage from one rebuild to the next and only the
 * first `n` vertices and `ni` indices are current; anything after is left from a bigger
 * rebuild. Cutting them to size freed and regrew them on every rebuild (D56).
 */
export interface Strip {
  /** xyz triples. */
  pos: number[];
  /** One value per vertex: 1 between the poles, falling to 0 at the fade end. */
  alpha: number[];
  idx: number[];
  /** Current vertices and indices. */
  n: number;
  ni: number;
}

export interface Bands {
  /** The first `count` entries are current, sorted along the span. */
  stations: number[];
  wRed: number[];
  wAmber: number[];
  count: number;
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
  return { pos: [], alpha: [], idx: [], n: 0, ni: 0 };
}

export function makeBands(): Bands {
  return {
    stations: [], wRed: [], wAmber: [], count: 0,
    red: strip(), amber: strip(), redEdge: strip(), amberEdge: strip(), greenEdge: strip(),
    version: 0,
  };
}

/** Halving steps when closing in on the point where a band shuts. */
const BISECT_STEPS = 24;

/** Heights of the wire samples above the floor, refreshed once per rebuild. */
let heightsBuf = new Float64Array(64);
/** The lowest of those heights, or 0 if any sample is at or below the floor. */
let lowest = 0;

function heights(w: Wire): Float64Array {
  if (heightsBuf.length < w.count) heightsBuf = new Float64Array(w.count);
  const floorY = w.frame.floorY;
  let low = Infinity;
  for (let i = 0; i < w.count; i++) {
    const y = w.poly[i * 3 + 1] - floorY;
    heightsBuf[i] = y;
    if (y < low) low = y;
  }
  lowest = low > 0 ? low : 0;
  return heightsBuf;
}

/** Which widths a call needs. Closing in on where one band shuts needs only that band. */
const RED = 1;
const AMBER = 2;
const BOTH = 3;

/**
 * Half-widths of both bands at station s.
 *
 * The wire lies in the span plane, so a distance to it splits into an in-plane part
 * (found once here) and the sideways part lat: d^2 = lat^2 + inPlane^2. Solving
 * d = limit gives the width exactly, with no bisection. The classifier does not use
 * this route, so the parity test compares two independent calculations.
 */
export function stationWidths(out: Widths, w: Wire, L: number, R: number, s: number): Widths {
  return widthsAt(out, w, heights(w), L, R, s);
}

/**
 * stationWidths with the heights already read. Only wire pieces within reach are visited. Every
 * point of the wire is at least `lowest` above the floor, so a piece wholly more than
 * sqrt((L + R)^2 - lowest^2) along the span from s is further than L + R from the tip's
 * circle, and one wholly more than R away is further than R from the upright ladder: neither
 * can give a width above 0. Lens Studio's JavaScript engine runs this loop about 80 times
 * slower than Node (PERF scenario), so it matters.
 */
function widthsAt(out: Widths, w: Wire, ys: Float64Array, L: number, R: number, s: number, want = BOTH): Widths {
  const n = w.count;
  const S = w.frame.S;
  const step = S / (n - 1);
  const reach = L + R;
  const tipOn = (want & AMBER) !== 0;
  const upOn = (want & RED) !== 0;
  const gap = reach * reach - lowest * lowest;
  const tipSpan = tipOn && gap > 0 ? Math.sqrt(gap) : 0;
  const span = upOn && R > tipSpan ? R : tipSpan;
  let i0 = Math.floor((s - span) / step);
  let i1 = Math.ceil((s + span) / step) + 1;
  if (i0 < 1) i0 = 1;
  if (i1 > n - 1) i1 = n - 1;
  const lo = s - R;
  const hi = s + R;
  let tip2 = Infinity;
  let up2 = Infinity;
  for (let i = i0; i <= i1; i++) {
    const s1 = (S * (i - 1)) / (n - 1);
    const s2 = (S * i) / (n - 1);
    const y1 = ys[i - 1];
    const y2 = ys[i];
    if (tipOn) {
      const ds = s2 - s1;
      const dy = y2 - y1;
      const len2 = ds * ds + dy * dy;
      // Nearest point of this piece to the foot (s, 0).
      let t = len2 > 0 ? ((s - s1) * ds - y1 * dy) / len2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const fx = s1 + t * ds - s;
      const fy = y1 + t * dy;
      const d2 = fx * fx + fy * fy;
      if (d2 < tip2) tip2 = d2;
    }
    if (upOn && s2 >= lo && s1 <= hi) {
      const u2 = uprightSq(s, L, s1, y1, s2, y2);
      if (u2 < up2) up2 = u2;
    }
  }
  const a2 = reach * reach - tip2;
  const r2 = R * R - up2;
  out.amber = a2 > 0 ? Math.sqrt(a2) : 0;
  out.red = r2 > 0 ? Math.sqrt(r2) : 0;
  return out;
}

/** In-plane squared distance from the upright ladder (s, 0..L) to a wire piece. */
function uprightSq(s: number, L: number, s1: number, y1: number, s2: number, y2: number): number {
  const lo = s1 < s2 ? s1 : s2;
  const hi = s1 < s2 ? s2 : s1;
  if (s >= lo && s <= hi && hi > lo) {
    const y = y1 + ((s - s1) / (s2 - s1)) * (y2 - y1);
    if (y >= 0 && y <= L) return 0;
  }
  // Otherwise the closest pair includes an end of the ladder or an end of the piece.
  let best = ptSegSq(s, 0, s1, y1, s2, y2);
  let d = ptSegSq(s, L, s1, y1, s2, y2);
  if (d < best) best = d;
  d = ptSegSq(s1, y1, s, 0, s, L);
  if (d < best) best = d;
  d = ptSegSq(s2, y2, s, 0, s, L);
  return d < best ? d : best;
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

/** Fills the station list and widths, sorted along the span. */
export function bandWidths(b: Bands, w: Wire, L: number, R: number, count: number): void {
  const ys = heights(w);
  const S = w.frame.S;
  b.count = 0;
  for (let i = FADE_STEPS; i >= 1; i--) addStation(b, w, ys, L, R, (-FADE_CM * i) / FADE_STEPS);
  for (let k = 0; k < count; k++) addStation(b, w, ys, L, R, (S * k) / (count - 1));
  for (let i = 1; i <= FADE_STEPS; i++) addStation(b, w, ys, L, R, S + (FADE_CM * i) / FADE_STEPS);
  addCuspStations(b, w, ys, L, R);
}

/**
 * Where a band closes to nothing its edge turns vertical, and straight pieces between
 * far-apart stations cut the corner. Add a few stations packed against that point.
 * Uses the widths bandWidths already has to find the stations either side of it.
 */
function addCuspStations(b: Bands, w: Wire, ys: Float64Array, L: number, R: number): void {
  const st = b.stations;
  const n0 = b.count;
  for (let i = 0; i + 1 < n0; i++) {
    for (let pass = 0; pass < 2; pass++) {
      const widths = pass === 0 ? b.wRed : b.wAmber;
      const a = widths[i];
      const c = widths[i + 1];
      if (a > 0 === c > 0) continue;
      let inside = a > 0 ? st[i] : st[i + 1];
      let outside = a > 0 ? st[i + 1] : st[i];
      const open = inside;
      for (let k = 0; k < BISECT_STEPS; k++) {
        const mid = (inside + outside) / 2;
        widthsAt(wOut, w, ys, L, R, mid, pass === 0 ? RED : AMBER);
        if ((pass === 0 ? wOut.red : wOut.amber) > 0) inside = mid;
        else outside = mid;
      }
      addStation(b, w, ys, L, R, outside);
      for (let k = 0; k < CUSP_FRACTIONS.length; k++) addStation(b, w, ys, L, R, inside + (open - inside) * CUSP_FRACTIONS[k]);
    }
  }
  // The first n0 are sorted; slot each new one in, moving the three lists together. Stable,
  // like the sort it replaces, and it makes no arrays.
  const wr = b.wRed;
  const wa = b.wAmber;
  for (let i = n0; i < b.count; i++) {
    const s = st[i];
    const r = wr[i];
    const a = wa[i];
    let j = i - 1;
    while (j >= 0 && st[j] > s) {
      st[j + 1] = st[j];
      wr[j + 1] = wr[j];
      wa[j + 1] = wa[j];
      j--;
    }
    st[j + 1] = s;
    wr[j + 1] = r;
    wa[j + 1] = a;
  }
}

const CUSP_FRACTIONS = [0.004, 0.02, 0.06, 0.14, 0.3, 0.6];

function addStation(b: Bands, w: Wire, ys: Float64Array, L: number, R: number, s: number): void {
  widthsAt(wOut, w, ys, L, R, s);
  const i = b.count++;
  b.stations[i] = s;
  b.wRed[i] = wOut.red;
  b.wAmber[i] = wOut.amber;
}

// The span frame of the rebuild in progress, read once so each vertex is a few multiplies.
// Lens Studio's JavaScript engine pays for every property read (PERF scenario).
let fAx = 0, fAz = 0, fUx = 1, fUz = 0, fNx = 0, fNz = 1, fY = 0, fS = 0;

function vert(m: Strip, s: number, lat: number): void {
  const p = m.n * 3;
  m.pos[p] = fAx + fUx * s + fNx * lat;
  m.pos[p + 1] = fY;
  m.pos[p + 2] = fAz + fUz * s + fNz * lat;
  const past = s < 0 ? -s : s > fS ? s - fS : 0;
  const a = 1 - past / FADE_CM;
  m.alpha[m.n] = a > 0 ? a : 0;
  m.n++;
}

/** Two triangles over the last four vertices. */
function tris(m: Strip): void {
  const k = m.n - 4;
  const i = m.ni;
  m.idx[i] = k;
  m.idx[i + 1] = k + 1;
  m.idx[i + 2] = k + 2;
  m.idx[i + 3] = k + 1;
  m.idx[i + 4] = k + 3;
  m.idx[i + 5] = k + 2;
  m.ni += 6;
}

function quad(m: Strip, s1: number, a1: number, b1: number, s2: number, a2: number, b2: number): void {
  vert(m, s1, a1);
  vert(m, s1, b1);
  vert(m, s2, a2);
  vert(m, s2, b2);
  tris(m);
}

/** Starts a strip over. Its arrays keep their storage (see Strip). */
function begin(m: Strip): void {
  m.n = 0;
  m.ni = 0;
}

/** Rebuilds every band mesh. Call only when the wire, L or R changed. */
export function stripMeshes(b: Bands, w: Wire, L: number, R: number, count: number, lift = 1): Bands {
  bandWidths(b, w, L, R, count);
  const f = w.frame;
  fAx = f.A.x; fAz = f.A.z; fUx = f.u.x; fUz = f.u.z; fNx = f.n.x; fNz = f.n.z;
  fY = f.floorY + lift;
  fS = f.S;
  begin(b.red);
  begin(b.amber);
  begin(b.redEdge);
  begin(b.amberEdge);
  begin(b.greenEdge);
  let dash = 0;
  for (let i = 0; i + 1 < b.count; i++) {
    const s1 = b.stations[i];
    const s2 = b.stations[i + 1];
    const r1 = b.wRed[i];
    const r2 = b.wRed[i + 1];
    const a1 = b.wAmber[i];
    const a2 = b.wAmber[i + 1];
    if (r1 > 0 || r2 > 0) {
      quad(b.red, s1, -r1, r1, s2, -r2, r2);
      for (let side = -1; side <= 1; side += 2) edge(b.redEdge, s1, side * r1, s2, side * r2);
    }
    if (a1 > r1 || a2 > r2) {
      for (let side = -1; side <= 1; side += 2) {
        quad(b.amber, s1, side * r1, side * a1, s2, side * r2, side * a2);
        edge(b.greenEdge, s1, side * (a1 + 6), s2, side * (a2 + 6));
      }
      dash = dashed(b.amberEdge, s1, a1, s2, a2, dash);
    }
  }
  b.version++;
  return b;
}

function edge(m: Strip, s1: number, l1: number, s2: number, l2: number): void {
  const ds = s2 - s1;
  const dl = l2 - l1;
  const len = Math.sqrt(ds * ds + dl * dl) || 1;
  const os = (-dl / len) * EDGE_HALF_CM;
  const ol = (ds / len) * EDGE_HALF_CM;
  vert(m, s1 - os, l1 - ol);
  vert(m, s1 + os, l1 + ol);
  vert(m, s2 - os, l2 - ol);
  vert(m, s2 + os, l2 + ol);
  tris(m);
}

/** Draws dashes along one station gap on both sides and returns the running length. */
function dashed(m: Strip, s1: number, l1: number, s2: number, l2: number, start: number): number {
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
        edge(m, s1 + (s2 - s1) * f1, side * (l1 + (l2 - l1) * f1), s1 + (s2 - s1) * f2, side * (l1 + (l2 - l1) * f2));
      }
    }
    d += Math.max(run, 1e-6);
  }
  return (start + len) % period;
}
