// Accuracy eval, ENGINE_SPEC section 7. Simulated people with shaky aim measure a known wire.
// The engine sees only their rays. Run: npm run eval
import { mkdirSync, writeFileSync } from "node:fs";
import { evalCatenary, lowestPoint } from "../../Assets/Scripts/Core/catenary";
import { defaultConfig } from "../../Assets/Scripts/Core/constants";
import { pointPolyline } from "../../Assets/Scripts/Core/geometry";
import { MeasurementSession } from "../../Assets/Scripts/Core/measure";
import { Ray, perturbDir } from "../../Assets/Scripts/Core/rays";
import { gaussian, mulberry32 } from "../../Assets/Scripts/Core/rng";
import { v3 } from "../../Assets/Scripts/Core/vec";
import { makeWire } from "../../Assets/Scripts/Core/wire";
import { EYE, TrueWire, rayTo } from "../test/helpers";

const TRIALS = Number(process.env.TRIALS ?? 2000);
const NOISE = [0.25, 0.5, 0.75, 1.0, 1.5];
const cfg = defaultConfig();

interface Plan {
  id: string;
  label: string;
  a: number;
  /** Distance from the pole base when pinching it. */
  base: number;
  /** Where along the span sightings may land, as fractions. */
  spread: [number, number];
}

const PLANS: Plan[] = [
  { id: "spec", label: "Spec: a=1800, bases from 6 m", a: 1800, base: 600, spread: [0.1, 0.9] },
  { id: "real_6m", label: "Ordinary sag (a=18000), bases from 6 m", a: 18000, base: 600, spread: [0.1, 0.9] },
  { id: "real_4m", label: "Ordinary sag (a=18000), bases from 4 m", a: 18000, base: 400, spread: [0.1, 0.9] },
];

function pct(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

function run(plan: Plan, noise: number) {
  const u = mulberry32(1000 + Math.round(noise * 100) + plan.a + plan.base);
  const g = gaussian(u);
  const rad = (noise * Math.PI) / 180;
  const jitter = (r: Ray): Ray => ({ o: r.o, d: perturbDir(v3(), r.d, rad * g(), rad * g()) });
  const T = new TrueWire(v3(-1750, 0, 0), v3(1750, 0, 0), 690, plan.a);
  const errs: number[] = [];
  const sigmas: number[] = [];
  let inRule = 0, inSigma = 0, inSleeve = 0, failed = 0, flagged = 0;
  for (let k = 0; k < TRIALS; k++) {
    const m = new MeasurementSession(cfg, makeWire(cfg.polySamples), 0);
    for (const p of [T.A, T.B]) {
      const ang = (u() - 0.5) * 1.2;
      m.pinch(jitter(rayTo(v3(p.x + plan.base * Math.sin(ang), EYE, p.z + plan.base * Math.cos(ang)), p)));
    }
    const n = 3 + Math.floor(u() * 3);
    for (let i = 0; i < n; i++) {
      const [lo, hi] = plan.spread;
      // Sightings are spread evenly with a little wander, as a person asked to would do.
      const f = lo + ((hi - lo) * (i + 0.5 * u() + 0.25)) / n;
      const t = T.at(T.S * f);
      m.pinch(jitter(rayTo(v3(t.x + (u() - 0.5) * 200, EYE, t.z + 400 + 400 * u()), t)));
    }
    if (m.phase !== "ready") {
      failed++;
      continue;
    }
    if (m.flagged) flagged++;
    const S = m.wire.frame.S;
    errs.push(Math.abs(lowestPoint(m.wire.cat, S).y - T.low));
    sigmas.push(m.sigma);
    let worst = 0;
    for (let i = 0; i <= 40; i++) {
      const q = T.at((T.S * i) / 40);
      worst = Math.max(worst, pointPolyline(m.wire.poly, m.wire.count, q.x, q.y, q.z));
    }
    if (worst <= cfg.ruleCm + cfg.kSigma * m.sigma) inRule++;
    if (worst <= cfg.kSigma * m.sigma) inSigma++;
    if (worst <= cfg.kSigma * m.sigma + cfg.sagAllowCm) inSleeve++;
  }
  errs.sort((a, b) => a - b);
  sigmas.sort((a, b) => a - b);
  const done = errs.length;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const r3 = (x: number) => Math.round(x * 1000) / 1000;
  return {
    plan: plan.id, noiseDeg: noise, trials: TRIALS, completed: done, failed, flagged,
    lowMedianCm: r1(pct(errs, 0.5)), lowP95Cm: r1(pct(errs, 0.95)),
    sigmaMedianCm: r1(pct(sigmas, 0.5)), sigmaP95Cm: r1(pct(sigmas, 0.95)),
    /** The spec's measure. Loose: it counts the 10 ft itself as error room. */
    coverageRulePlus2Sigma: r3(inRule / done),
    /** Strict: the true wire is within 2 sigma of the fit, so the 10 ft is intact. */
    coverage2Sigma: r3(inSigma / done),
    /** Strict, plus the 30 cm sag allowance the sleeve also carries. */
    coverage2SigmaPlusSag: r3(inSleeve / done),
  };
}

const rows = PLANS.flatMap((p) => NOISE.map((n) => run(p, n)));
const out = new URL("../../docs/figures/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("accuracy.json", out), JSON.stringify({
  note: "Simulated. The engine assumes 0.75 degrees of aim noise in every row, whatever the true noise was.",
  config: cfg, plans: PLANS, rows,
}, null, 2) + "\n");
for (const p of PLANS) {
  console.log(`\n${p.label}`);
  console.table(Object.fromEntries(rows.filter((r) => r.plan === p.id).map((r) => [r.noiseDeg + " deg", {
    "median cm": r.lowMedianCm, "p95 cm": r.lowP95Cm, "sigma med": r.sigmaMedianCm,
    "spec cover": r.coverageRulePlus2Sigma, "2-sigma cover": r.coverage2Sigma,
    "+sag cover": r.coverage2SigmaPlusSag, failed: r.failed, flagged: r.flagged,
  }])));
}
