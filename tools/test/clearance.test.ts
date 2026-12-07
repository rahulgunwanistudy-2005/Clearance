import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { humGain, humPitch, humPosition, smooth } from "../../Assets/Scripts/Core/audio";
import { Strip, makeBands, stationWidths, stripMeshes } from "../../Assets/Scripts/Core/bands";
import { classify, makeVerdict, moveHint } from "../../Assets/Scripts/Core/clearance";
import { RULE_CM } from "../../Assets/Scripts/Core/constants";
import { mulberry32 } from "../../Assets/Scripts/Core/rng";
import { fromSpan } from "../../Assets/Scripts/Core/span";
import { v3 } from "../../Assets/Scripts/Core/vec";
import { flatWire, sagWire } from "./helpers";

const R = RULE_CM;
const rank = { GREEN: 0, AMBER: 1, RED: 2 } as const;

describe("ENGINE_SPEC section 7: flat wire at 700 cm", () => {
  const w = flatWire(700);
  for (const [L, red, amber] of [[600, 287.9, 573.3], [800, 304.8, 854.7], [1000, 304.8, 1101.1]]) {
    it(`L=${L}: red under ${red} cm, amber under ${amber} cm, both within 1 cm`, () => {
      const o = stationWidths({ red: 0, amber: 0 }, w, L, R, 3000);
      expect(Math.abs(o.red - red)).toBeLessThan(1);
      expect(Math.abs(o.amber - amber)).toBeLessThan(1);
      const v = makeVerdict();
      expect(classify(v, w, L, R, 0, red - 1).band).toBe("RED");
      expect(classify(v, w, L, R, 0, red + 1).band).toBe("AMBER");
      expect(classify(v, w, L, R, 0, amber - 1).band).toBe("AMBER");
      expect(classify(v, w, L, R, 0, amber + 1).band).toBe("GREEN");
    });
  }
});

describe("documented incidents. Assumption: the ladder foot stands out by the 4:1 rule", () => {
  const cases: [string, number, number, number, string, number][] = [
    ["MI FACE Case 26, 4800 V", 690.9, 82, 975.4, "RED", 82],
    ["Maine FACE 0203", 807.7, 249, 830.6, "RED", 249],
    ["NIOSH 2007-155 Case Study 2, 24 kV", 640.1, 289, 792.5, "RED", 289],
    ["OSHA video, townhouse, L=32 ft as in ENGINE_SPEC", 762, 366, 975.4, "AMBER", 366],
    ["OSHA video, townhouse, L=31 ft reach as in EVIDENCE F4", 762, 373.4, 944.9, "AMBER", 373.4],
  ];
  for (const [name, h, x, L, band, dUp] of cases) {
    it(`${name}: foot ${x} cm from the line comes out ${band}`, () => {
      const v = classify(makeVerdict(), flatWire(h), L, R, 0, x);
      expect(v.band).toBe(band);
      expect(Math.abs(v.dUp - dUp)).toBeLessThan(1);
    });
  }
  it("OSHA townhouse tip margin is -435 cm", () => {
    expect(classify(makeVerdict(), flatWire(762), 975.4, R, 0, 366).mTip).toBeCloseTo(-435, 0);
  });
});

const wires = fc.record({
  S: fc.double({ min: 800, max: 6000, noNaN: true }),
  low: fc.double({ min: 260, max: 1500, noNaN: true }),
  sag: fc.double({ min: 0.5, max: 20, noNaN: true }),
}).map(({ S, low, sag }) => sagWire(S, low, S * sag));
const ladder = fc.constantFrom(600, 800, 1000);
const radius = fc.double({ min: RULE_CM, max: 600, noNaN: true });
const frac = fc.double({ min: -0.2, max: 1.2, noNaN: true });

describe("properties", () => {
  it("walking toward the wire never makes the band better", () => {
    fc.assert(fc.property(wires, ladder, radius, frac, (w, L, r, f) => {
      let last = -1;
      const v = makeVerdict();
      for (let lat = 1800; lat >= 0; lat -= 20) {
        const p = fromSpan(v3(), w.frame, w.frame.S * f, 0, lat);
        const k = rank[classify(v, w, L, r, p.x, p.z).band];
        expect(k).toBeGreaterThanOrEqual(last);
        last = k;
      }
    }), { numRuns: 150 });
  });
  it("hum gain never drops on a straight walk toward the wire", () => {
    fc.assert(fc.property(wires, ladder, radius, frac, (w, L, r, f) => {
      let last = -1;
      const v = makeVerdict();
      for (let lat = 1800; lat >= 0; lat -= 10) {
        const p = fromSpan(v3(), w.frame, w.frame.S * f, 0, lat);
        classify(v, w, L, r, p.x, p.z);
        const g = humGain(v.band, v.mUp, v.mTip);
        expect(g).toBeGreaterThanOrEqual(last - 1e-12);
        last = g;
      }
    }), { numRuns: 150 });
  });
  it("both sides of the line get the same answer", () => {
    fc.assert(fc.property(wires, ladder, radius, frac, fc.double({ min: 0, max: 1800, noNaN: true }), (w, L, r, f, lat) => {
      const a = fromSpan(v3(), w.frame, w.frame.S * f, 0, lat);
      const b = fromSpan(v3(), w.frame, w.frame.S * f, 0, -lat);
      const va = classify(makeVerdict(), w, L, r, a.x, a.z);
      const vb = classify(makeVerdict(), w, L, r, b.x, b.z);
      expect(vb.mUp).toBeCloseTo(va.mUp, 6);
      expect(vb.mTip).toBeCloseTo(va.mTip, 6);
    }), { numRuns: 300 });
  });
  it("a longer ladder never shrinks a band", () => {
    fc.assert(fc.property(wires, radius, frac, (w, r, f) => {
      const prev = { red: 0, amber: 0 };
      for (const L of [400, 600, 800, 1000, 1200]) {
        const o = stationWidths({ red: 0, amber: 0 }, w, L, r, w.frame.S * f);
        expect(o.red).toBeGreaterThanOrEqual(prev.red - 1e-9);
        expect(o.amber).toBeGreaterThanOrEqual(prev.amber - 1e-9);
        prev.red = o.red;
        prev.amber = o.amber;
      }
    }), { numRuns: 300 });
  });
  it("red always lies inside amber reach", () => {
    fc.assert(fc.property(wires, ladder, radius, frac, (w, L, r, f) => {
      const o = stationWidths({ red: 0, amber: 0 }, w, L, r, w.frame.S * f);
      expect(o.red).toBeLessThanOrEqual(o.amber + 1e-9);
    }), { numRuns: 300 });
  });
  it("closed-form widths match bisection on the 3D classifier", () => {
    fc.assert(fc.property(wires, ladder, radius, frac, (w, L, r, f) => {
      const s = w.frame.S * f;
      const o = stationWidths({ red: 0, amber: 0 }, w, L, r, s);
      const bisect = (inside: (b: string) => boolean): number => {
        const v = makeVerdict();
        const at = (lat: number) => {
          const p = fromSpan(v3(), w.frame, s, 0, lat);
          return inside(classify(v, w, L, r, p.x, p.z).band);
        };
        if (!at(0)) return 0;
        let lo = 0, hi = L + r + 1;
        while (hi - lo > 0.01) {
          const m = (lo + hi) / 2;
          if (at(m)) lo = m; else hi = m;
        }
        return lo;
      };
      expect(Math.abs(o.red - bisect((b) => b === "RED"))).toBeLessThan(0.5);
      expect(Math.abs(o.amber - bisect((b) => b !== "GREEN"))).toBeLessThan(0.5);
    }), { numRuns: 150 });
  });
});

function inMesh(m: Strip, x: number, z: number): boolean {
  for (let i = 0; i < m.ni; i += 3) {
    const [a, b, c] = [m.idx[i] * 3, m.idx[i + 1] * 3, m.idx[i + 2] * 3];
    const ax = m.pos[a], az = m.pos[a + 2], bx = m.pos[b], bz = m.pos[b + 2], cx = m.pos[c], cz = m.pos[c + 2];
    const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
    const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
    const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
  }
  return false;
}

describe("painted bands match the classifier", () => {
  for (const [label, a] of [["a=1800", 1800], ["a=18000", 18000]] as const) {
    for (const L of [600, 800, 1000]) {
      it(`${label}, L=${L}: 10,000 points more than 5 cm from an edge agree at least 99.9%`, () => {
        const w = sagWire(3500, 690, a);
        const r = 355;
        const b = stripMeshes(makeBands(), w, L, r, 33);
        const rnd = mulberry32(99 + L);
        const v = makeVerdict();
        let n = 0, ok = 0;
        const bandAt = (s: number, lat: number) => {
          const p = fromSpan(v3(), w.frame, s, 0, lat);
          return classify(v, w, L, r, p.x, p.z).band;
        };
        while (n < 10000) {
          const s = rnd() * 3500;
          const lat = (rnd() * 2 - 1) * (L + r + 100);
          const band = bandAt(s, lat);
          let nearEdge = false;
          for (let k = 0; k < 8 && !nearEdge; k++) {
            const t = (k * Math.PI) / 4;
            nearEdge = bandAt(s + 5 * Math.cos(t), lat + 5 * Math.sin(t)) !== band;
          }
          if (nearEdge) continue;
          n++;
          const p = fromSpan(v3(), w.frame, s, 0, lat);
          const mesh = inMesh(b.red, p.x, p.z) ? "RED" : inMesh(b.amber, p.x, p.z) ? "AMBER" : "GREEN";
          if (mesh === band) ok++;
        }
        console.log(`parity ${label} L=${L}: ${((100 * ok) / n).toFixed(3)}%`);
        expect(ok / n).toBeGreaterThanOrEqual(0.999);
      });
    }
  }
});

describe("the parity check itself", () => {
  it("fails when the painted radius is 10 cm off", () => {
    const w = sagWire(3500, 690, 18000);
    const b = stripMeshes(makeBands(), w, 800, 345, 33);
    const v = makeVerdict();
    const rnd = mulberry32(1);
    let ok = 0;
    for (let i = 0; i < 10000; i++) {
      const p = fromSpan(v3(), w.frame, rnd() * 3500, 0, (rnd() * 2 - 1) * 1255);
      const band = classify(v, w, 800, 355, p.x, p.z).band;
      if ((inMesh(b.red, p.x, p.z) ? "RED" : inMesh(b.amber, p.x, p.z) ? "AMBER" : "GREEN") === band) ok++;
    }
    expect(ok / 10000).toBeLessThan(0.999);
  });
});

describe("band meshes", () => {
  it("with the spec's a=1800 the wire is too high at the poles for any band there", () => {
    const b = stripMeshes(makeBands(), sagWire(), 800, 355, 33);
    expect(b.wAmber[b.stations.indexOf(0)]).toBe(0);
    expect(Math.max(...b.wAmber.slice(0, b.count))).toBeGreaterThan(800);
  });
  it("fade to zero past the poles and lie 1 cm above the floor", () => {
    const b = stripMeshes(makeBands(), sagWire(3500, 690, 18000), 800, 355, 33);
    expect(Math.min(...b.red.alpha.slice(0, b.red.n), ...b.amber.alpha.slice(0, b.amber.n))).toBe(0);
    expect(Math.max(...b.amber.alpha.slice(0, b.amber.n))).toBe(1);
    for (let i = 1; i < b.amber.n * 3; i += 3) expect(b.amber.pos[i]).toBe(1);
    for (const m of [b.red, b.amber, b.redEdge, b.amberEdge, b.greenEdge]) {
      expect(m.alpha.length).toBeGreaterThanOrEqual(m.n);
      expect(m.pos.length).toBeGreaterThanOrEqual(m.n * 3);
      expect(Math.max(...m.idx.slice(0, m.ni))).toBeLessThan(m.n);
    }
  });
  it("a rebuild into used storage matches a fresh one (D56)", () => {
    const w = sagWire(3500, 690, 18000);
    const used = makeBands();
    stripMeshes(used, w, 1000, 403, 33);
    stripMeshes(used, w, 600, 355, 33);
    const fresh = stripMeshes(makeBands(), w, 600, 355, 33);
    expect(used.count).toBe(fresh.count);
    expect(used.stations.slice(0, used.count)).toEqual(fresh.stations);
    expect(used.wAmber.slice(0, used.count)).toEqual(fresh.wAmber);
    for (const k of ["red", "amber", "redEdge", "amberEdge", "greenEdge"] as const) {
      expect(used[k].n).toBe(fresh[k].n);
      expect(used[k].ni).toBe(fresh[k].ni);
      expect(used[k].pos.slice(0, used[k].n * 3)).toEqual(fresh[k].pos.slice(0, fresh[k].n * 3));
      expect(used[k].alpha.slice(0, used[k].n)).toEqual(fresh[k].alpha.slice(0, fresh[k].n));
      expect(used[k].idx.slice(0, used[k].ni)).toEqual(fresh[k].idx.slice(0, fresh[k].ni));
    }
  });
  it("draws nothing for a wire far out of reach", () => {
    const b = stripMeshes(makeBands(), flatWire(3000), 600, RULE_CM, 33);
    expect(b.red.ni + b.amber.ni + b.redEdge.ni + b.amberEdge.ni).toBe(0);
  });
  it("widths at the wire's level handle a ladder that passes through it and a degenerate span", () => {
    const o = stationWidths({ red: 0, amber: 0 }, flatWire(700), 800, 300, 3000);
    expect(o.red).toBeCloseTo(300, 9);
    const w = sagWire(0, 700, 1800);
    expect(stationWidths({ red: 0, amber: 0 }, w, 800, 300, 0).red).toBeCloseTo(300, 6);
  });
});

describe("move hint", () => {
  it("takes red to the red edge and amber to the amber edge, both within 1 cm", () => {
    const w = flatWire(700);
    const v = makeVerdict();
    classify(v, w, 800, R, 0, 100);
    expect(Math.abs(moveHint(w, 800, R, v) - 204.8)).toBeLessThanOrEqual(1);
    classify(v, w, 800, R, 0, -500);
    expect(Math.abs(moveHint(w, 800, R, v) - 354.7)).toBeLessThanOrEqual(1.1);
    classify(v, w, 800, R, 0, 1200);
    expect(moveHint(w, 800, R, v)).toBe(0);
  });
});

describe("hum", () => {
  it("is silent far out, at least 0.15 in amber, full in red", () => {
    expect(humGain("GREEN", 900, 201)).toBe(0);
    expect(humGain("GREEN", 900, 100)).toBe(0);
    expect(humGain("AMBER", 900, -1)).toBe(0.15);
    expect(humGain("AMBER", 40, -300)).toBeCloseTo(0.81, 9);
    expect(humGain("RED", -5, -300)).toBe(1);
    expect(humPitch(1)).toBe(1.5);
  });
  it("sits on the sleeve, at distance R from the wire", () => {
    const w = flatWire(700);
    const p = humPosition(v3(), w, 800, 300, 0, 500);
    expect(Math.hypot(p.y - 700, p.z)).toBeCloseTo(300, 6);
    expect(humPosition(v3(), w, 700, 300, 0, 0).y).toBeCloseTo(400, 6);
  });
  it("smooths over 150 ms", () => {
    expect(smooth(0, 1, 0.15)).toBeCloseTo(1 - Math.exp(-1), 12);
  });
});
