import { describe, expect, it } from "vitest";
import { Config, defaultConfig } from "../../Assets/Scripts/Core/constants";
import { MSG, MeasurementSession } from "../../Assets/Scripts/Core/measure";
import { monteCarloSigma } from "../../Assets/Scripts/Core/uncertainty";
import { v3 } from "../../Assets/Scripts/Core/vec";
import { makeWire } from "../../Assets/Scripts/Core/wire";
import { lowestPoint } from "../../Assets/Scripts/Core/catenary";
import { EYE, TrueWire, rayTo } from "./helpers";

const T = new TrueWire();
const baseRay = (p: { x: number; z: number }, side = 600) => rayTo(v3(p.x * 0.95, EYE, p.z + side), v3(p.x, 0, p.z));
const wireRay = (f: number, side = 600) => {
  const t = T.at(T.S * f);
  return rayTo(v3(t.x, EYE, t.z + side), t);
};
function fresh(cfg: Partial<Config> = {}): MeasurementSession {
  const c = { ...defaultConfig(), ...cfg };
  return new MeasurementSession(c, makeWire(c.polySamples), 0);
}
function withBases(): MeasurementSession {
  const m = fresh();
  m.pinch(baseRay(T.A));
  m.pinch(baseRay(T.B));
  return m;
}

describe("measurement flow", () => {
  it("goes poleA, poleB, measuring, ready", () => {
    const m = fresh();
    const seen = [m.phase];
    m.pinch(baseRay(T.A)); seen.push(m.phase);
    m.pinch(baseRay(T.B)); seen.push(m.phase);
    for (const f of [0.3, 0.5, 0.7]) { m.pinch(wireRay(f)); seen.push(m.phase); }
    expect(seen).toEqual(["poleA", "poleB", "measuring", "measuring", "measuring", "ready"]);
    expect(Math.abs(lowestPoint(m.wire.cat, m.wire.frame.S).y - 690)).toBeLessThan(1);
    expect(m.sleeveR).toBeCloseTo(304.8 + 2 * m.sigma + 30, 9);
  });
  it("takes up to five sightings", () => {
    const m = withBases();
    for (const f of [0.2, 0.35, 0.5, 0.65, 0.8]) expect(m.pinch(wireRay(f))).toBe(true);
    expect(m.pinch(wireRay(0.4))).toBe(false);
    expect(m.message).toBe(MSG.full);
  });
  it("undo walks all the way back and past the start does nothing", () => {
    const m = withBases();
    for (const f of [0.2, 0.4, 0.6, 0.8]) m.pinch(wireRay(f));
    const v = m.version;
    const phases = [];
    for (let i = 0; i < 7; i++) { m.undo(); phases.push(m.phase); }
    expect(phases).toEqual(["ready", "measuring", "measuring", "measuring", "poleB", "poleA", "poleA"]);
    expect(m.version).toBe(v + 1);
  });
  it("uses a World Query ground point instead of the floor plane", () => {
    const m = fresh();
    m.pinch(baseRay(T.A), v3(-1700, 12, -390));
    expect(m.bases[0].point).toEqual({ x: -1700, y: 0, z: -390 });
  });
});

describe("rejections, with their exact words", () => {
  const say = (m: MeasurementSession, r: ReturnType<typeof rayTo>) => {
    expect(m.pinch(r)).toBe(false);
    return m.message;
  };
  it("pole base: 5 degrees down is the limit", () => {
    const d = (deg: number) => rayTo(v3(0, 160, 0), v3(100, 160 - 100 * Math.tan((deg * Math.PI) / 180), 0));
    expect(say(fresh(), d(4.9))).toBe("Look lower, at the foot of the pole");
    expect(fresh().pinch(d(5.1))).toBe(true);
  });
  it("pole base: too far", () => {
    const m = fresh({ baseMaxRangeCm: 1000 });
    expect(say(m, rayTo(v3(0, 160, 0), v3(1500, 0, 0)))).toBe("Too far away. Walk closer to the pole");
  });
  it("poles under 3 m apart", () => {
    const m = fresh();
    m.pinch(rayTo(v3(0, 160, 0), v3(400, 0, 0)));
    expect(say(m, rayTo(v3(0, 160, 0), v3(400, 0, 299)))).toBe("Those poles are too close together. Pick the other pole");
    expect(m.pinch(rayTo(v3(0, 160, 0), v3(400, 0, 301)))).toBe(true);
  });
  it("sighting along the line", () => {
    const m = withBases();
    const t = T.at(1750);
    const ang = (deg: number) => rayTo(v3(t.x - 1000, t.y, t.z + 1000 * Math.tan((deg * Math.PI) / 180)), t);
    expect(say(m, ang(14.9))).toBe("Step to the side of the line");
    expect(m.pinch(ang(15.1))).toBe(true);
  });
  it("looking away from the line", () => {
    const t = T.at(1750);
    expect(say(withBases(), rayTo(v3(t.x, EYE, t.z + 600), v3(t.x, EYE + 500, t.z + 1200)))).toBe("Turn to face the line");
  });
  it("too low, too high, and past the poles", () => {
    expect(say(withBases(), rayTo(v3(0, EYE, 200), v3(0, 249, -400)))).toBe("Too low to be the wire. Look up at the wire");
    expect(say(withBases(), rayTo(v3(0, EYE, 2000), v3(0, 4001, -400)))).toBe("Too high to be the wire. Look at the wire");
    expect(say(withBases(), rayTo(v3(2600, EYE, 200), v3(2650, 700, -400)))).toBe("Look at the wire between the poles");
    expect(say(withBases(), rayTo(v3(-2600, EYE, 200), v3(-2650, 700, -400)))).toBe("Look at the wire between the poles");
  });
  it("one bad sighting is flagged, and undoing it clears the flag", () => {
    const m = withBases();
    for (const f of [0.2, 0.4, 0.6, 0.8]) m.pinch(wireRay(f));
    expect(m.flagged).toBe(false);
    m.pinch(rayTo(v3(0, EYE, 200), v3(0, 900, -400)));
    expect(m.message).toBe("One sighting looks off. Undo it.");
    m.undo();
    expect(m.flagged).toBe(false);
    expect(m.message).toBe("");
  });
  it("a hopeless aim never produces a sleeve", () => {
    const m = fresh({ aimSigmaDeg: 30 });
    m.pinch(baseRay(T.A));
    m.pinch(baseRay(T.B));
    for (const f of [0.3, 0.5, 0.7]) m.pinch(wireRay(f));
    expect(m.phase).toBe("measuring");
    expect(m.message).toBe("Aim was too unsteady to measure. Undo and try again");
  });
});

describe("uncertainty", () => {
  const run = (n: number, sigmaDeg?: number, cfg = defaultConfig()) => {
    const m = withBases();
    for (const f of [0.2, 0.35, 0.5, 0.65, 0.8].slice(0, n)) m.pinch(wireRay(f));
    return monteCarloSigma(m.bases, m.sights, n, 0, cfg, sigmaDeg);
  };
  it("is the same every time for one seed", () => {
    expect(run(3).sigma).toBe(run(3).sigma);
    expect(run(3, 0.75, { ...defaultConfig(), mcSeed: 1 }).sigma).not.toBe(run(3).sigma);
  });
  it("grows with aim noise and is zero without any", () => {
    let last = -1;
    for (const d of [0, 0.25, 0.5, 0.75, 1, 1.5]) {
      const s = run(5, d).sigma;
      expect(s).toBeGreaterThan(last);
      last = s;
    }
    expect(run(5, 0).sigma).toBeLessThan(0.01);
  });
  it("five sightings give a tighter wire than three", () => {
    expect(run(5).sigma).toBeLessThan(run(3).sigma);
  });
  it("takes under 50 ms for five sightings", () => {
    const m = withBases();
    for (const f of [0.2, 0.35, 0.5, 0.65, 0.8]) m.pinch(wireRay(f));
    const times: number[] = [];
    for (let i = 0; i < 9; i++) {
      const t0 = performance.now();
      monteCarloSigma(m.bases, m.sights, 5, 0, defaultConfig());
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    console.log(`Monte Carlo, 5 sightings: median ${times[4].toFixed(2)} ms, worst ${times[8].toFixed(2)} ms`);
    expect(times[8]).toBeLessThan(50);
  });
});
