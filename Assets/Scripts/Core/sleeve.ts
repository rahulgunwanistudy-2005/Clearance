import { evalCatenary } from "./catenary";
import { Wire } from "./wire";

export const RING_GAP_CM = 50;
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

/** Thin rings round the wire at radius R, plus 4 long hairlines. No solid tube. */
export function sleeveMesh(w: Wire, R: number, thickness = 2): SleeveMesh {
  const f = w.frame;
  const rings = Math.min(MAX_RINGS, Math.max(2, Math.floor(f.S / RING_GAP_CM) + 1));
  const m: SleeveMesh = { pos: [], ringIdx: [], hairIdx: [], rings, perRing: RING_SIDES * 18 };
  const put = (s: number, along: number, ang: number, r: number): void => {
    // Slope of the wire, so each ring stands square to it.
    const t = Math.atan(Math.sinh((s - w.cat.s0) / w.cat.a));
    const side = r * Math.cos(ang);
    const upn = r * Math.sin(ang);
    const ds = along * Math.cos(t) - upn * Math.sin(t);
    const dy = along * Math.sin(t) + upn * Math.cos(t);
    m.pos.push(
      f.A.x + f.u.x * (s + ds) + f.n.x * side,
      f.floorY + evalCatenary(w.cat, s) + dy,
      f.A.z + f.u.z * (s + ds) + f.n.z * side
    );
  };
  for (let k = 0; k < rings; k++) {
    const s = (f.S * k) / (rings - 1);
    const base = m.pos.length / 3;
    for (let i = 0; i < RING_SIDES; i++) {
      const ang = (2 * Math.PI * i) / RING_SIDES;
      // A three-sided thread shows from every direction, unlike a flat ribbon.
      put(s, -thickness / 2, ang, R);
      put(s, thickness / 2, ang, R);
      put(s, 0, ang, R + thickness);
    }
    for (let i = 0; i < RING_SIDES; i++) {
      const a = base + i * 3;
      const b = base + ((i + 1) % RING_SIDES) * 3;
      for (let e = 0; e < 3; e++) {
        const e2 = (e + 1) % 3;
        m.ringIdx.push(a + e, b + e, a + e2, b + e, b + e2, a + e2);
      }
    }
  }
  for (let h = 0; h < 4; h++) {
    const ang = (Math.PI / 2) * h + Math.PI / 4;
    const base = m.pos.length / 3;
    const half = thickness / 2 / R;
    for (let k = 0; k <= HAIRLINE_STEPS; k++) {
      const s = (f.S * k) / HAIRLINE_STEPS;
      put(s, 0, ang - half, R);
      put(s, 0, ang + half, R);
      if (k < HAIRLINE_STEPS) {
        const a = base + k * 2;
        m.hairIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  return m;
}
