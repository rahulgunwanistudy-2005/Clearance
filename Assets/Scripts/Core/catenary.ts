// The wire's shape: y(s) = c + a (cosh((s - s0) / a) - 1).

export interface Catenary {
  a: number;
  s0: number;
  c: number;
  rms: number;
  iterations: number;
  straight: boolean;
}

export const A_MAX = 1e6;
const MIN_CURVATURE = 1e-7;
const MAX_ITER = 50;
const STEP_TOL = 1e-6;

export function makeCatenary(): Catenary {
  return { a: A_MAX, s0: 0, c: 0, rms: 0, iterations: 0, straight: true };
}

/** cosh(x) - 1 without losing digits when x is tiny. */
function coshm1(x: number): number {
  const h = Math.sinh(x / 2);
  return 2 * h * h;
}

export function evalCatenary(k: Catenary, s: number): number {
  return k.c + k.a * coshm1((s - k.s0) / k.a);
}

/** Lowest point of the wire between the poles. */
export function lowestPoint(k: Catenary, S: number): { s: number; y: number } {
  const s = Math.min(S, Math.max(0, k.s0));
  return { s, y: evalCatenary(k, s) };
}

export interface Parabola {
  al: number;
  be: number;
  ga: number;
}

/** Least-squares y = al s^2 + be s + ga. Centred and scaled so it stays accurate. */
export function parabolaInit(s: ArrayLike<number>, y: ArrayLike<number>, n: number): Parabola {
  let m = 0;
  let ym = 0;
  for (let i = 0; i < n; i++) {
    m += s[i] / n;
    ym += y[i] / n;
  }
  let w = 0;
  for (let i = 0; i < n; i++) w = Math.max(w, Math.abs(s[i] - m));
  if (w < 1e-9) return { al: 0, be: 0, ga: ym };
  let s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let i = 0; i < n; i++) {
    const x = (s[i] - m) / w;
    const x2 = x * x;
    s1 += x;
    s2 += x2;
    s3 += x2 * x;
    s4 += x2 * x2;
    t0 += y[i];
    t1 += x * y[i];
    t2 += x2 * y[i];
  }
  const A = [s4, s3, s2, s3, s2, s1, s2, s1, n];
  const b = [t2, t1, t0];
  if (!solve3(A, b)) {
    // Too few distinct positions for a curve: use the straight line through them.
    const slope = s2 > 0 ? (t1 - s1 * ym) / (s2 - s1 * s1 / n) / w : 0;
    return { al: 0, be: slope, ga: ym - slope * m };
  }
  const al = b[0] / (w * w);
  const be = b[1] / w - 2 * al * m;
  const ga = b[2] - (b[1] * m) / w + al * m * m;
  return { al, be, ga };
}

/** Gaussian elimination with pivoting on a 3x3 system, in place. */
function solve3(A: number[], b: number[]): boolean {
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(A[r * 3 + c]) > Math.abs(A[p * 3 + c])) p = r;
    if (Math.abs(A[p * 3 + c]) < 1e-10) return false;
    if (p !== c) {
      for (let k = 0; k < 3; k++) {
        const t = A[c * 3 + k];
        A[c * 3 + k] = A[p * 3 + k];
        A[p * 3 + k] = t;
      }
      const t = b[c];
      b[c] = b[p];
      b[p] = t;
    }
    for (let r = c + 1; r < 3; r++) {
      const f = A[r * 3 + c] / A[c * 3 + c];
      for (let k = c; k < 3; k++) A[r * 3 + k] -= f * A[c * 3 + k];
      b[r] -= f * b[c];
    }
  }
  for (let c = 2; c >= 0; c--) {
    for (let k = c + 1; k < 3; k++) b[c] -= A[c * 3 + k] * b[k];
    b[c] /= A[c * 3 + c];
  }
  return true;
}

function sumSq(k: Catenary, s: ArrayLike<number>, y: ArrayLike<number>, n: number): number {
  let q = 0;
  for (let i = 0; i < n; i++) {
    const r = evalCatenary(k, s[i]) - y[i];
    q += r * r;
  }
  return q;
}

/** A straight line written as a catenary with a = 1e6. */
function setStraight(k: Catenary, s: ArrayLike<number>, y: ArrayLike<number>, n: number): void {
  let sm = 0, ym = 0;
  for (let i = 0; i < n; i++) {
    sm += s[i] / n;
    ym += y[i] / n;
  }
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (s[i] - sm) * (s[i] - sm);
    sxy += (s[i] - sm) * (y[i] - ym);
  }
  const slope = sxx > 1e-9 ? sxy / sxx : 0;
  const x = Math.asinh(slope);
  k.a = A_MAX;
  k.s0 = sm - A_MAX * x;
  k.c = ym - A_MAX * coshm1(x);
  k.straight = true;
}

/**
 * Fits the wire to sightings: parabola start, then Levenberg-Marquardt on (a, s0, c)
 * with an analytic Jacobian. minA keeps noisy fits from curling tighter than any
 * real span could hang.
 */
export function fitCatenary(
  out: Catenary,
  s: ArrayLike<number>,
  y: ArrayLike<number>,
  n: number,
  minA = 1
): Catenary {
  const p = parabolaInit(s, y, n);
  out.iterations = 0;
  if (p.al < MIN_CURVATURE) {
    setStraight(out, s, y, n);
    out.rms = Math.sqrt(sumSq(out, s, y, n) / n);
    return out;
  }
  out.straight = false;
  out.a = Math.min(A_MAX, Math.max(minA, 1 / (2 * p.al)));
  out.s0 = -p.be / (2 * p.al);
  out.c = p.ga - (p.be * p.be) / (4 * p.al);

  let cost = sumSq(out, s, y, n);
  let lambda = 1e-3;
  const M = new Array<number>(9);
  const g = new Array<number>(3);
  const trial = makeCatenary();
  trial.straight = false;
  for (let it = 0; it < MAX_ITER; it++) {
    out.iterations = it + 1;
    let j00 = 0, j01 = 0, j02 = 0, j11 = 0, j12 = 0, j22 = 0, g0 = 0, g1 = 0, g2 = 0;
    for (let i = 0; i < n; i++) {
      const x = (s[i] - out.s0) / out.a;
      const sh = Math.sinh(x);
      const ja = coshm1(x) - x * sh;
      const js = -sh;
      const r = y[i] - evalCatenary(out, s[i]);
      j00 += ja * ja;
      j01 += ja * js;
      j02 += ja;
      j11 += js * js;
      j12 += js;
      j22 += 1;
      g0 += ja * r;
      g1 += js * r;
      g2 += r;
    }
    // A parameter the sightings say nothing about still needs a non-zero pivot.
    const d0 = lambda * j00 + 1e-12;
    const d1 = lambda * j11 + 1e-12;
    const d2 = lambda * j22;
    M[0] = j00 + d0; M[1] = j01; M[2] = j02;
    M[3] = j01; M[4] = j11 + d1; M[5] = j12;
    M[6] = j02; M[7] = j12; M[8] = j22 + d2;
    g[0] = g0; g[1] = g1; g[2] = g2;
    if (!solve3Scaled(M, g)) {
      lambda *= 10;
      continue;
    }
    trial.a = Math.min(A_MAX, Math.max(minA, out.a + g[0]));
    trial.s0 = out.s0 + g[1];
    trial.c = out.c + g[2];
    const next = sumSq(trial, s, y, n);
    const rel = Math.max(
      Math.abs(trial.a - out.a) / out.a,
      Math.abs(trial.s0 - out.s0) / (Math.abs(out.s0) + 1),
      Math.abs(trial.c - out.c) / (Math.abs(out.c) + 1)
    );
    if (next <= cost) {
      out.a = trial.a;
      out.s0 = trial.s0;
      out.c = trial.c;
      cost = next;
      lambda = Math.max(1e-12, lambda / 10);
    } else {
      lambda *= 10;
    }
    if (rel < STEP_TOL) break;
  }
  out.rms = Math.sqrt(cost / n);
  return out;
}

/** solve3 with symmetric scaling, because (a, s0, c) have very different sizes. */
function solve3Scaled(M: number[], g: number[]): boolean {
  const d0 = 1 / Math.sqrt(M[0]);
  const d1 = 1 / Math.sqrt(M[4]);
  const d2 = 1 / Math.sqrt(M[8]);
  M[0] = 1; M[4] = 1; M[8] = 1;
  M[1] *= d0 * d1; M[3] = M[1];
  M[2] *= d0 * d2; M[6] = M[2];
  M[5] *= d1 * d2; M[7] = M[5];
  g[0] *= d0; g[1] *= d1; g[2] *= d2;
  if (!solve3(M, g)) return false;
  g[0] *= d0; g[1] *= d1; g[2] *= d2;
  return true;
}
