import { describe, expect, it } from "vitest";
import {
  A_MAX, Catenary, evalCatenary, fitCatenary, lowestPoint, makeCatenary, parabolaInit,
} from "../../Assets/Scripts/Core/catenary";
import { gaussian, mulberry32 } from "../../Assets/Scripts/Core/rng";

const truth = (a: number, s0: number, c: number): Catenary => ({ a, s0, c, rms: 0, iterations: 0, straight: false });
const at3 = [1000, 1700, 2500];
const at4 = [700, 1400, 2100, 2800];
const at5 = [500, 1100, 1800, 2300, 3100];

function maxGap(f: (s: number) => number, g: (s: number) => number): number {
  let m = 0;
  for (let s = 0; s <= 3500; s += 25) m = Math.max(m, Math.abs(f(s) - g(s)));
  return m;
}

describe("catenary fit", () => {
  for (const [a, s0, c] of [[1800, 1750, 690], [18000, 1750, 690], [6000, 1500, 720]]) {
    for (const s of [at3, at4, at5]) {
      it(`recovers a=${a} s0=${s0} c=${c} from ${s.length} clean sightings to under 1 cm`, () => {
        const k = truth(a, s0, c);
        const fit = fitCatenary(makeCatenary(), s, s.map((x) => evalCatenary(k, x)), s.length);
        expect(maxGap((x) => evalCatenary(fit, x), (x) => evalCatenary(k, x))).toBeLessThan(1);
        expect(fit.iterations).toBeLessThanOrEqual(50);
      });
    }
  }
  for (const s of [at3, at4, at5]) {
    it(`recovers a parabola with ordinary sag (85 cm over 35 m) from ${s.length} clean sightings to under 1 cm`, () => {
      const p = (x: number) => 690 + (x - 1750) ** 2 / (2 * 18000);
      const fit = fitCatenary(makeCatenary(), s, s.map(p), s.length);
      expect(maxGap((x) => evalCatenary(fit, x), p)).toBeLessThan(1);
    });
  }
  it("parabola start is exact on a parabola", () => {
    const p = parabolaInit([0, 100, 300], [1, 1 + 0.5 * 100 + 0.01 * 1e4, 1 + 150 + 0.01 * 9e4], 3);
    expect(p.al).toBeCloseTo(0.01, 9);
    expect(p.be).toBeCloseTo(0.5, 7);
    expect(p.ga).toBeCloseTo(1, 5);
  });
  it("converges inside 50 iterations on 500 noisy cases and never returns NaN", () => {
    const g = gaussian(mulberry32(11));
    const k = truth(1800, 1750, 690);
    for (let i = 0; i < 500; i++) {
      const s = i % 3 === 0 ? at3 : i % 3 === 1 ? at4 : at5;
      const fit = fitCatenary(makeCatenary(), s, s.map((x) => evalCatenary(k, x) + 25 * g()), s.length, 875);
      expect(fit.iterations).toBeLessThanOrEqual(50);
      expect(Number.isFinite(evalCatenary(fit, 0))).toBe(true);
      expect(Number.isFinite(fit.rms)).toBe(true);
    }
  });
  it("a straight wire clamps a to 1e6 and keeps its slope", () => {
    const p = (x: number) => 600 + 0.05 * x;
    const fit = fitCatenary(makeCatenary(), at4, at4.map(p), 4);
    expect(fit.straight).toBe(true);
    expect(fit.a).toBe(A_MAX);
    expect(maxGap((x) => evalCatenary(fit, x), p)).toBeLessThan(2);
  });
  it("a wire that bends the wrong way is treated as straight", () => {
    const fit = fitCatenary(makeCatenary(), at3, [700, 760, 700], 3);
    expect(fit.straight).toBe(true);
    expect(fit.rms).toBeGreaterThan(10);
  });
  it("sightings at one spot do not break it", () => {
    const fit = fitCatenary(makeCatenary(), [1000, 1000, 1000], [700, 710, 690], 3);
    expect(evalCatenary(fit, 1000)).toBeCloseTo(700, 3);
    const two = fitCatenary(makeCatenary(), [1000, 1000, 2000], [700, 700, 800], 3);
    // The spec's a = 1e6 clamp still curves by s^2 / 2a, up to 0.5 cm over this 10 m gap (DECISIONS D13).
    expect(Math.abs(evalCatenary(two, 2000) - 800)).toBeLessThan(0.5);
  });
  it("one bad sighting out of five pushes the residual over 30 cm", () => {
    const k = truth(1800, 1750, 690);
    const y = at5.map((x) => evalCatenary(k, x));
    y[2] += 200;
    expect(fitCatenary(makeCatenary(), at5, y, 5).rms).toBeGreaterThan(30);
    y[2] -= 200;
    expect(fitCatenary(makeCatenary(), at5, y, 5).rms).toBeLessThan(0.01);
  });
  it("lowest point is clamped to the span", () => {
    expect(lowestPoint(truth(1800, 1750, 690), 3500)).toEqual({ s: 1750, y: 690 });
    expect(lowestPoint(truth(1800, -500, 690), 3500).s).toBe(0);
    expect(lowestPoint(truth(1800, 9000, 690), 3500).s).toBe(3500);
  });
});
