import { describe, expect, it } from "vitest";
import { pointPolyline, segPolyline, segSegDist } from "../../Assets/Scripts/Core/geometry";
import { perturbDir, rayFloor, rayPlane } from "../../Assets/Scripts/Core/rays";
import { gaussian, mulberry32 } from "../../Assets/Scripts/Core/rng";
import { fromSpan, latOf, makeSpan, sOf, setSpan } from "../../Assets/Scripts/Core/span";
import { dot, length, normalize, rotate, v3 } from "../../Assets/Scripts/Core/vec";
import { feetDown, feetUp, metresDown, metresFeet, metresUp } from "../../Assets/Scripts/Core/units";
import { NB, readyLine } from "../../Assets/Scripts/Core/card";

/** The card joins numbers to units with no-break spaces; compare as plain text. */
const sp = (s: string): string => s.replace(/\u00a0/g, " ");

describe("rays", () => {
  it("hits the floor where trigonometry says", () => {
    const d = normalize(v3(1, -1, 0));
    expect(rayFloor({ o: v3(0, 160, 0), d }, 0)).toBeCloseTo(160 * Math.SQRT2, 6);
  });
  it("misses the floor when looking level or up, or when already below it", () => {
    expect(rayFloor({ o: v3(0, 160, 0), d: v3(1, 0, 0) }, 0)).toBeNaN();
    expect(rayFloor({ o: v3(0, 160, 0), d: v3(0, 1, 0) }, 0)).toBeNaN();
    expect(rayFloor({ o: v3(0, -5, 0), d: v3(0, -1, 0) }, 0)).toBeNaN();
  });
  it("meets a plane in front, never behind or alongside", () => {
    const n = v3(0, 0, 1);
    expect(rayPlane({ o: v3(0, 0, 500), d: v3(0, 0, -1) }, v3(), n)).toBeCloseTo(500, 9);
    expect(rayPlane({ o: v3(0, 0, 500), d: v3(0, 0, 1) }, v3(), n)).toBeNaN();
    expect(rayPlane({ o: v3(0, 0, 500), d: v3(1, 0, 0) }, v3(), n)).toBeNaN();
  });
  it("turns a direction by exactly the asked angle, in any direction", () => {
    for (const d of [v3(0, -1, 0), v3(0, 0.999, 0.04), v3(1, 0, 0), v3(0.3, -0.5, 0.7)]) {
      normalize(d);
      const out = perturbDir(v3(), d, 0.01, 0);
      expect(length(out)).toBeCloseTo(1, 12);
      expect(Math.acos(dot(out, d))).toBeCloseTo(0.01, 6);
      const two = perturbDir(v3(), d, 0.003, 0.004);
      expect(Math.acos(dot(two, d))).toBeCloseTo(0.005, 5);
    }
  });
});

describe("rng", () => {
  it("repeats for the same seed and differs for another", () => {
    const a = mulberry32(1), b = mulberry32(1), c = mulberry32(2);
    const x = a();
    expect(b()).toBe(x);
    expect(c()).not.toBe(x);
  });
  it("gaussian has mean 0 and deviation 1", () => {
    const g = gaussian(mulberry32(7));
    let m = 0, v = 0;
    const n = 100000;
    for (let i = 0; i < n; i++) {
      const x = g();
      m += x / n;
      v += (x * x) / n;
    }
    expect(Math.abs(m)).toBeLessThan(0.02);
    expect(Math.abs(v - 1)).toBeLessThan(0.02);
  });
});

describe("span frame", () => {
  it("is orthonormal and converts both ways", () => {
    const f = setSpan(makeSpan(), v3(100, 0, 200), v3(400, 50, 600), 10);
    expect(f.S).toBeCloseTo(500, 9);
    expect(dot(f.u, f.n)).toBeCloseTo(0, 12);
    expect(length(f.n)).toBeCloseTo(1, 12);
    const p = fromSpan(v3(), f, 120, 300, -45);
    expect(p.y).toBeCloseTo(310, 9);
    expect(sOf(f, p.x, p.z)).toBeCloseTo(120, 9);
    expect(latOf(f, p.x, p.z)).toBeCloseTo(-45, 9);
  });
  it("does not blow up on two equal bases", () => {
    const f = setSpan(makeSpan(), v3(1, 0, 1), v3(1, 0, 1), 0);
    expect(f.S).toBe(0);
    expect(length(f.u)).toBe(1);
  });
});

describe("segment distance", () => {
  it("crossing, skew and end-to-end", () => {
    expect(segSegDist(v3(-1, 0, 0), v3(1, 0, 0), v3(0, -1, 0), v3(0, 1, 0))).toBeCloseTo(0, 12);
    expect(segSegDist(v3(-1, 0, 0), v3(1, 0, 0), v3(0, -1, 3), v3(0, 1, 3))).toBeCloseTo(3, 12);
    expect(segSegDist(v3(0, 0, 0), v3(1, 0, 0), v3(4, 4, 0), v3(9, 4, 0))).toBeCloseTo(5, 12);
    expect(segSegDist(v3(0, 0, 0), v3(1, 0, 0), v3(-5, 4, 0), v3(-3, 4, 0))).toBeCloseTo(5, 12);
  });
  it("parallel segments, overlapping or not", () => {
    expect(segSegDist(v3(0, 0, 0), v3(10, 0, 0), v3(3, 2, 0), v3(7, 2, 0))).toBeCloseTo(2, 12);
    expect(segSegDist(v3(0, 0, 0), v3(10, 0, 0), v3(13, 4, 0), v3(20, 4, 0))).toBeCloseTo(5, 12);
    expect(segSegDist(v3(0, 0, 0), v3(10, 0, 0), v3(20, 4, 0), v3(13, 4, 0))).toBeCloseTo(5, 12);
  });
  it("degenerate segments act as points", () => {
    const p = v3(0, 3, 0);
    expect(segSegDist(p, p, v3(-5, 0, 0), v3(5, 0, 0))).toBeCloseTo(3, 12);
    expect(segSegDist(v3(-5, 0, 0), v3(5, 0, 0), p, p)).toBeCloseTo(3, 12);
    expect(segSegDist(p, p, v3(4, 0, 0), v3(4, 0, 0))).toBeCloseTo(5, 12);
  });
  it("agrees with dense sampling on 300 random pairs", () => {
    const r = mulberry32(3);
    const rp = () => v3(r() * 10, r() * 10, r() * 10);
    for (let i = 0; i < 300; i++) {
      const a = rp(), b = rp(), c = rp(), d = rp();
      let best = Infinity;
      for (let s = 0; s <= 60; s++) for (let t = 0; t <= 60; t++) {
        const u = s / 60, v = t / 60;
        best = Math.min(best, Math.hypot(
          a.x + (b.x - a.x) * u - c.x - (d.x - c.x) * v,
          a.y + (b.y - a.y) * u - c.y - (d.y - c.y) * v,
          a.z + (b.z - a.z) * u - c.z - (d.z - c.z) * v
        ));
      }
      const got = segSegDist(a, b, c, d);
      expect(got).toBeLessThanOrEqual(best + 1e-9);
      expect(got).toBeGreaterThan(best - 0.25);
    }
  });
  it("finds the nearest point on a polyline", () => {
    const poly = new Float64Array([0, 0, 0, 10, 0, 0, 10, 10, 0]);
    const out = v3();
    expect(pointPolyline(poly, 3, 12, 5, 0, out)).toBeCloseTo(2, 12);
    expect(out).toEqual({ x: 10, y: 5, z: 0 });
    expect(segPolyline(poly, 3, 13, 4, 0, 13, 6, 0, out)).toBeCloseTo(3, 12);
    expect(out.x).toBeCloseTo(10, 12);
    expect(pointPolyline(new Float64Array([1, 1, 1, 1, 1, 1]), 2, 1, 1, 4)).toBeCloseTo(3, 12);
  });
});

describe("vectors and units", () => {
  it("rotates like a camera: identity looks down -Z, 90 degree yaw looks down -X", () => {
    const h = Math.SQRT1_2;
    const f = rotate(v3(), { x: 0, y: h, z: 0, w: h }, 0, 0, -1);
    expect(f.x).toBeCloseTo(-1, 12);
    expect(f.z).toBeCloseTo(0, 12);
  });
  it("normalize leaves a zero vector alone", () => {
    expect(normalize(v3())).toEqual(v3());
  });
  it("shows metres first, feet in brackets, and rounds toward caution", () => {
    expect(metresFeet(304.8)).toBe("3.0 m (10 ft)");
    expect(metresUp(201)).toBe("2.1");
    expect(metresUp(210)).toBe("2.1");
    expect(metresDown(119)).toBe("1.1");
    expect(feetUp(274.32)).toBe(9);
    expect(feetUp(275)).toBe(10);
    expect(feetDown(60)).toBe(1);
    expect(feetDown(304.8)).toBe(10);
  });
  it("puts feet after every metre value on the card line", () => {
    expect(sp(readyLine(800, "RED", true, 210, 0, 0))).toBe(
      "8 m (26 ft) ladder. Red. Move 2.1 m (7 ft) from the line. Call your utility.");
    expect(sp(readyLine(800, "GREEN", true, 0, 59, 68.4))).toBe(
      "8 m (26 ft) ladder. Clear of the 10 ft rule by 0.5 m (1 ft) (+/-0.7 m, 3 ft, already counted)");
    expect(sp(readyLine(1000, "AMBER", true, 290, 0, 0))).toBe(
      "10 m (33 ft) ladder. Amber. A tip from here reaches the sleeve. Move 2.9 m (10 ft) from the line.");
  });
  it("joins every number to its unit with a no-break space, so a wrap never strands the unit", () => {
    const line = readyLine(800, "GREEN", true, 0, 59, 68.4);
    expect(line).not.toMatch(/\d (m|ft)\b/);
    expect(line).toContain(`10${NB}ft rule`);
    expect(readyLine(800, "RED", true, 210, 0, 0)).toContain(`2.1${NB}m (7${NB}ft)`);
  });
});
