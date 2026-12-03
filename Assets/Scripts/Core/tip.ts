import { GRAVITY_CM } from "./constants";
import { pointPolyline, segPolyline } from "./geometry";
import { Vec3, v3 } from "./vec";
import { Wire } from "./wire";

export const TIP_DT = 1 / 240;
export const TIP_THETA0 = 0.05;

export interface TipContact {
  t: number;
  theta: number;
  spark: Vec3;
}

export interface TipRun {
  foot: Vec3;
  /** Level unit direction the ladder falls in. */
  dirX: number;
  dirZ: number;
  L: number;
  /** theta at each 1/240 s step, from start until flat on the ground. */
  thetas: number[];
  contact: TipContact | null;
}

/** theta'' = (3 g / 2 L) sin(theta): a uniform rod pivoting at its foot. */
export function rodStep(theta: number, omega: number, L: number, dt: number, out: { theta: number; omega: number }): void {
  const k = (3 * GRAVITY_CM) / (2 * L);
  const k1t = omega, k1w = k * Math.sin(theta);
  const k2t = omega + (dt / 2) * k1w, k2w = k * Math.sin(theta + (dt / 2) * k1t);
  const k3t = omega + (dt / 2) * k2w, k3w = k * Math.sin(theta + (dt / 2) * k2t);
  const k4t = omega + dt * k3w, k4w = k * Math.sin(theta + dt * k3t);
  out.theta = theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  out.omega = omega + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
}

/** The whole fall from theta0 to flat, as a list of angles. */
export function rodFall(L: number, theta0 = TIP_THETA0): number[] {
  const thetas = [theta0];
  const st = { theta: theta0, omega: 0 };
  while (st.theta < Math.PI / 2) {
    rodStep(st.theta, st.omega, L, TIP_DT, st);
    thetas.push(Math.min(st.theta, Math.PI / 2));
  }
  return thetas;
}

/** Runs the fall from floor point (x, z) toward the nearest wire point. */
export function tipRun(w: Wire, L: number, R: number, x: number, z: number): TipRun {
  const y = w.frame.floorY;
  const near = v3();
  pointPolyline(w.poly, w.count, x, y, z, near);
  let dx = near.x - x;
  let dz = near.z - z;
  const h = Math.sqrt(dx * dx + dz * dz);
  if (h > 1e-6) {
    dx /= h;
    dz /= h;
  } else {
    // Straight under the wire every direction is as bad as any other.
    dx = w.frame.n.x;
    dz = w.frame.n.z;
  }
  const run: TipRun = { foot: v3(x, y, z), dirX: dx, dirZ: dz, L, thetas: rodFall(L), contact: null };
  const spark = v3();
  for (let i = 0; i < run.thetas.length; i++) {
    const th = run.thetas[i];
    const reach = L * Math.sin(th);
    const d = segPolyline(w.poly, w.count, x, y, z, x + dx * reach, y + L * Math.cos(th), z + dz * reach, spark);
    if (d < R) {
      run.contact = { t: i * TIP_DT, theta: th, spark };
      break;
    }
  }
  return run;
}

/** theta at time t, interpolated. Clamps at both ends. */
export function thetaAt(run: TipRun, t: number): number {
  const f = t / TIP_DT;
  const last = run.thetas.length - 1;
  if (f <= 0) return run.thetas[0];
  if (f >= last) return run.thetas[last];
  const i = Math.floor(f);
  return run.thetas[i] + (f - i) * (run.thetas[i + 1] - run.thetas[i]);
}
