import { Catenary, evalCatenary, fitCatenary, makeCatenary } from "./catenary";
import { Config } from "./constants";
import { Ray, perturbDir, rayFloor, rayPlane } from "./rays";
import { gaussian, mulberry32 } from "./rng";
import { makeSpan, sOf, setSpan } from "./span";
import { Vec3, v3 } from "./vec";

export interface BaseObs {
  ray: Ray;
  /** Where the engine put the pole base (floor plane or World Query). */
  point: Vec3;
}

export interface SigmaResult {
  sigma: number;
  used: number;
  discarded: number;
  perStation: Float64Array;
}

/** Tightest curl a fit may take: a quarter of the span. See docs/DECISIONS.md D9. */
export function minCurveA(S: number): number {
  return S / 4;
}

/** Repeats the whole measurement with jittered aim and returns the spread of the wire. */
export function monteCarloSigma(
  bases: BaseObs[], sights: Ray[], nSights: number, floorY: number, cfg: Config,
  aimSigmaDeg: number = cfg.aimSigmaDeg
): SigmaResult {
  const rnd = gaussian(mulberry32(cfg.mcSeed));
  const sig = (aimSigmaDeg * Math.PI) / 180;
  const K = cfg.stations;
  // Welford running mean and squared deviation, one xyz triple per station.
  const mean = new Float64Array(K * 3);
  const m2 = new Float64Array(K * 3);
  const frame = makeSpan();
  const cat: Catenary = makeCatenary();
  const s = new Float64Array(nSights);
  const y = new Float64Array(nSights);
  const pts = [v3(), v3()];
  const ray: Ray = { o: v3(), d: v3() };
  let used = 0;
  let discarded = 0;

  for (let run = 0; run < cfg.mcSamples; run++) {
    let ok = true;
    for (let b = 0; b < 2; b++) {
      const src = bases[b];
      const nominal = rayFloor(src.ray, floorY);
      ray.o = src.ray.o;
      perturbDir(ray.d, src.ray.d, sig * rnd(), sig * rnd());
      const t = rayFloor(ray, floorY);
      if (!(t < cfg.baseMaxRangeCm * 2) || !(nominal > 0)) {
        ok = false;
        continue;
      }
      pts[b].x = src.point.x + (ray.o.x + t * ray.d.x) - (src.ray.o.x + nominal * src.ray.d.x);
      pts[b].z = src.point.z + (ray.o.z + t * ray.d.z) - (src.ray.o.z + nominal * src.ray.d.z);
    }
    setSpan(frame, pts[0], pts[1], floorY);
    if (frame.S < 1) ok = false;
    for (let i = 0; i < nSights; i++) {
      ray.o = sights[i].o;
      perturbDir(ray.d, sights[i].d, sig * rnd(), sig * rnd());
      const t = rayPlane(ray, frame.A, frame.n);
      if (!(t > 0)) {
        ok = false;
        continue;
      }
      s[i] = sOf(frame, ray.o.x + t * ray.d.x, ray.o.z + t * ray.d.z);
      y[i] = ray.o.y + t * ray.d.y - floorY;
    }
    if (!ok) {
      discarded++;
      continue;
    }
    fitCatenary(cat, s, y, nSights, minCurveA(frame.S));
    used++;
    for (let k = 0; k < K; k++) {
      const sk = (frame.S * k) / (K - 1);
      const px = frame.A.x + frame.u.x * sk;
      const py = floorY + evalCatenary(cat, sk);
      const pz = frame.A.z + frame.u.z * sk;
      push(mean, m2, k * 3, used, px);
      push(mean, m2, k * 3 + 1, used, py);
      push(mean, m2, k * 3 + 2, used, pz);
    }
  }

  const perStation = new Float64Array(K);
  let sigma = 0;
  for (let k = 0; k < K; k++) {
    const v = (m2[k * 3] + m2[k * 3 + 1] + m2[k * 3 + 2]) / Math.max(1, used - 1);
    perStation[k] = Math.sqrt(v);
    sigma = Math.max(sigma, perStation[k]);
  }
  // Too many broken runs means the spread is unknown, not small.
  if (discarded > cfg.mcSamples / 10) sigma = Infinity;
  return { sigma, used, discarded, perStation };
}

function push(mean: Float64Array, m2: Float64Array, i: number, n: number, v: number): void {
  const d = v - mean[i];
  mean[i] += d / n;
  m2[i] += d * (v - mean[i]);
}
