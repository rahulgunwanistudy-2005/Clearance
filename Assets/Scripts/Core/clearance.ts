import { pointPolyline, segPolyline } from "./geometry";
import { latOf, sOf } from "./span";
import { Wire } from "./wire";

export type Band = "GREEN" | "AMBER" | "RED";

export interface Verdict {
  band: Band;
  dUp: number;
  dTip: number;
  mUp: number;
  mTip: number;
  s: number;
  lat: number;
  /** False past either pole, where nothing has been measured. */
  measured: boolean;
}

export function makeVerdict(): Verdict {
  return { band: "GREEN", dUp: 0, dTip: 0, mUp: 0, mTip: 0, s: 0, lat: 0, measured: false };
}

/** Classifies a ladder foot at floor point (x, z). L and R in cm. */
export function classify(out: Verdict, w: Wire, L: number, R: number, x: number, z: number): Verdict {
  const y = w.frame.floorY;
  out.dUp = segPolyline(w.poly, w.count, x, y, z, x, y + L, z);
  out.dTip = pointPolyline(w.poly, w.count, x, y, z);
  out.mUp = out.dUp - R;
  out.mTip = out.dTip - (L + R);
  out.band = out.mUp < 0 ? "RED" : out.mTip < 0 ? "AMBER" : "GREEN";
  out.s = sOf(w.frame, x, z);
  out.lat = latOf(w.frame, x, z);
  out.measured = out.s >= 0 && out.s <= w.frame.S;
  return out;
}

const probe = makeVerdict();

/** Sideways distance from the line to the next band out, by bisection to 1 cm. */
export function moveHint(w: Wire, L: number, R: number, v: Verdict): number {
  if (v.band === "GREEN") return 0;
  const side = v.lat < 0 ? -1 : 1;
  const f = w.frame;
  const bx = f.A.x + f.u.x * v.s;
  const bz = f.A.z + f.u.z * v.s;
  const from = Math.abs(v.lat);
  const stillIn = (lat: number): boolean => {
    classify(probe, w, L, R, bx + f.n.x * side * lat, bz + f.n.z * side * lat);
    return v.band === "RED" ? probe.band === "RED" : probe.band !== "GREEN";
  };
  let lo = from;
  let hi = v.band === "RED" ? R + 1 : L + R + 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2;
    if (stillIn(mid)) lo = mid;
    else hi = mid;
  }
  return hi - from;
}
