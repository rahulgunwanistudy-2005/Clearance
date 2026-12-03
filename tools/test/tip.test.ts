import { describe, expect, it } from "vitest";
import { classify, makeVerdict } from "../../Assets/Scripts/Core/clearance";
import { GRAVITY_CM } from "../../Assets/Scripts/Core/constants";
import { mulberry32 } from "../../Assets/Scripts/Core/rng";
import { TIP_DT, rodFall, rodStep, thetaAt, tipRun } from "../../Assets/Scripts/Core/tip";
import { flatWire, sagWire } from "./helpers";

describe("falling rod", () => {
  for (const L of [600, 800, 1000]) {
    it(`L=${L}: early motion matches theta0 cosh(k t) to 0.1%`, () => {
      // Small angle: sin(theta) is theta, so the exact answer is theta0 cosh(k t).
      const k = Math.sqrt((3 * GRAVITY_CM) / (2 * L));
      const st = { theta: 0.001, omega: 0 };
      for (let i = 0; i < 240; i++) rodStep(st.theta, st.omega, L, TIP_DT, st);
      expect(Math.abs(st.theta / (0.001 * Math.cosh(k)) - 1)).toBeLessThan(1e-3);
    });
    it(`L=${L}: hanging rod swings with the textbook small-angle period to 0.1%`, () => {
      // The same equation about the hanging position is a pendulum with w^2 = 3g / 2L.
      const T = 2 * Math.PI / Math.sqrt((3 * GRAVITY_CM) / (2 * L));
      const st = { theta: Math.PI + 0.01, omega: 0 };
      let t = 0, prev = st.theta, crossings = 0, first = 0, last = 0;
      while (crossings < 5) {
        rodStep(st.theta, st.omega, L, TIP_DT, st);
        t += TIP_DT;
        if ((prev - Math.PI) * (st.theta - Math.PI) < 0) {
          const f = (prev - Math.PI) / (prev - st.theta);
          const tc = t - TIP_DT + f * TIP_DT;
          if (crossings === 0) first = tc;
          last = tc;
          crossings++;
        }
        prev = st.theta;
      }
      expect(Math.abs((last - first) / 2 / T - 1)).toBeLessThan(1e-3);
    });
    it(`L=${L}: energy is conserved to 1e-6 through the fall`, () => {
      const st = { theta: 0.05, omega: 0 };
      while (st.theta < Math.PI / 2) rodStep(st.theta, st.omega, L, TIP_DT, st);
      const expected = ((3 * GRAVITY_CM) / L) * (Math.cos(0.05) - Math.cos(st.theta));
      expect(Math.abs((st.omega * st.omega) / expected - 1)).toBeLessThan(1e-6);
    });
  }
  it("falls all the way to flat", () => {
    const th = rodFall(800);
    expect(th[0]).toBe(0.05);
    expect(th[th.length - 1]).toBe(Math.PI / 2);
    console.log("fall time 6/8/10 m:", [600, 800, 1000].map((L) => (rodFall(L).length * TIP_DT).toFixed(2)).join(" "));
  });
});

describe("first contact", () => {
  it("every amber foot touches the sleeve, no green foot does (900 random feet)", () => {
    const rnd = mulberry32(5);
    const v = makeVerdict();
    let amber = 0, green = 0, slowest = 0;
    for (let i = 0; i < 900; i++) {
      const L = [600, 800, 1000][i % 3];
      const w = sagWire(3500, 690, i % 2 ? 1800 : 18000);
      const R = 355;
      const x = (rnd() - 0.5) * 3500;
      const z = (rnd() * 2 - 1) * (L + R + 300);
      classify(v, w, L, R, x, z);
      const run = tipRun(w, L, R, x, z);
      if (v.band === "GREEN") {
        green++;
        expect(run.contact).toBeNull();
      } else if (v.band === "AMBER" && v.mTip < -1) {
        amber++;
        expect(run.contact).not.toBeNull();
        slowest = Math.max(slowest, run.contact!.t);
      }
    }
    expect(amber).toBeGreaterThan(100);
    expect(green).toBeGreaterThan(100);
    console.log(`slowest amber contact: ${slowest.toFixed(2)} s over ${amber} feet`);
  });
  it("touches at once when the foot is red, and the spark sits on the wire", () => {
    const run = tipRun(flatWire(700), 800, 305, 0, 100);
    expect(run.contact!.t).toBe(0);
    expect(run.contact!.spark.y).toBeCloseTo(700, 3);
    expect(run.contact!.spark.z).toBeCloseTo(0, 6);
  });
  it("picks a direction even directly under the wire", () => {
    const run = tipRun(flatWire(700), 800, 305, 0, 0);
    expect(Math.hypot(run.dirX, run.dirZ)).toBeCloseTo(1, 9);
  });
  it("theta(t) interpolates and clamps", () => {
    const run = tipRun(flatWire(700), 800, 305, 0, 2000);
    expect(thetaAt(run, -1)).toBe(0.05);
    expect(thetaAt(run, 99)).toBe(Math.PI / 2);
    const mid = thetaAt(run, 100.5 * TIP_DT);
    expect(mid).toBeGreaterThan(run.thetas[100]);
    expect(mid).toBeLessThan(run.thetas[101]);
  });
});
