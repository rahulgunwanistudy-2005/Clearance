// Headless versions of the done criteria. They drive the real engine the way the Lens
// does, from head poses and pinches. They are NOT LEAF runs: no Lens Studio is involved.
import { describe, expect, it } from "vitest";
import { lowestPoint } from "../../Assets/Scripts/Core/catenary";
import { defaultConfig } from "../../Assets/Scripts/Core/constants";
import { ClearanceEngine } from "../../Assets/Scripts/Core/engine";
import { v3 } from "../../Assets/Scripts/Core/vec";
import { EYE, TrueWire, lookAt, measure, rayTo, stand } from "./helpers";

/** The card joins numbers to units with no-break spaces; compare as plain text. */
const sp = (s: string): string => s.replace(/\u00a0/g, " ");

const DT = 1 / 60;
const REAL = () => new TrueWire(v3(-1750, 0, -400), v3(1750, 0, -400), 690, 18000);

function ready(w = new TrueWire(), cfg = defaultConfig()): ClearanceEngine {
  const e = new ClearanceEngine(0, cfg);
  measure(e, w);
  expect(e.frame.phase).toBe("ready");
  return e;
}
const low = (e: ClearanceEngine) => lowestPoint(e.frame.wire.cat, e.frame.wire.frame.S).y;

describe("headless C1: measure", () => {
  it("2 pole pinches and 3 sightings put the lowest point within 20 cm of the true wire", () => {
    for (const w of [new TrueWire(), REAL()]) {
      const e = ready(w);
      const err = Math.abs(low(e) - 690);
      console.log(`C1 a=${w.a}: lowest point error ${err.toFixed(4)} cm, sigma ${e.frame.sigma.toFixed(1)} cm, sleeve ${e.frame.sleeveR.toFixed(1)} cm`);
      expect(err).toBeLessThan(20);
    }
  });
  it("prompts run in order and only Undo is offered while measuring", () => {
    const e = new ClearanceEngine(0);
    const w = new TrueWire();
    const seen = [e.frame.prompt];
    expect(e.frame.buttons).toEqual([]);
    e.pinch(rayTo(v3(-1650, EYE, 200), w.A));
    seen.push(e.frame.prompt);
    expect(e.frame.buttons).toEqual(["undo"]);
    e.pinch(rayTo(v3(1650, EYE, 200), w.B));
    seen.push(e.frame.prompt);
    for (const f of [0.3, 0.5]) {
      const t = w.at(3500 * f);
      e.pinch(rayTo(v3(t.x, EYE, 200), t));
      seen.push(e.frame.prompt);
    }
    expect(seen).toEqual([
      "Look at the foot of a pole and pinch", "Now the other pole",
      "Look at the wire and pinch (1 of 3)", "Look at the wire and pinch (2 of 3)", "Look at the wire and pinch (3 of 3)",
    ]);
  });
});

describe("headless C2: bands under the feet", () => {
  it("1 m from the line with an 8 m ladder is red with a move hint; far out is green", () => {
    const e = ready(REAL());
    e.step(stand(0, -300), DT);
    expect(e.frame.here.band).toBe("RED");
    expect(e.frame.here.moveCm).toBeGreaterThan(0);
    expect(sp(e.frame.prompt)).toMatch(/^8 m \(26 ft\) ladder\. Red\. Move \d+\.\d m \(\d+ ft\) from the line\. Call your utility\.$/);
    e.step(stand(0, 600), DT);
    console.log("C2 at 10 m:", e.frame.here.band, "mTip", e.frame.here.mTip.toFixed(1), "-", e.frame.prompt);
    expect(e.frame.here.band).toBe("GREEN");
    expect(sp(e.frame.prompt)).toMatch(/^8 m \(26 ft\) ladder\. Clear of the 10 ft rule by \d+\.\d m \(\d+ ft\) \(\+\/-\d+\.\d m, \d+ ft, already counted\)$/);
  });
  it("after measuring, a stray pinch's message lasts 4 s, then the red line comes back", () => {
    const e = ready(REAL());
    e.step(stand(0, -300), DT);
    const red = e.frame.prompt;
    expect(red).toContain("Call your utility.");
    expect(e.pinch({ o: v3(0, EYE, -300), d: v3(0, -1, 0) })).toBe(false);
    e.step(stand(0, -300), DT);
    expect(e.frame.message).not.toBe("");
    for (let t = 0; t < 3.8; t += DT) e.step(stand(0, -300), DT);
    expect(e.frame.message).not.toBe("");
    for (let t = 0; t < 0.4; t += DT) e.step(stand(0, -300), DT);
    expect(e.frame.message).toBe("");
    expect(e.frame.prompt).toBe(red);
  });
  it("a button press clears a stray pinch's message", () => {
    const e = ready(REAL());
    e.step(stand(0, -300), DT);
    e.pinch({ o: v3(0, EYE, -300), d: v3(0, -1, 0) });
    expect(e.frame.message).not.toBe("");
    e.press("ladder");
    expect(e.frame.message).toBe("");
    expect(e.frame.ladderCm).toBe(1000);
  });
  it("with the spec's a=1800 the error bar is too wide for 10 m to be green (DECISIONS D12)", () => {
    const e = ready();
    e.step(stand(0, 600), DT);
    expect(e.frame.here.band).toBe("AMBER");
    expect(e.frame.sigma).toBeGreaterThan(40);
  });
  it("walking the hinted distance lands in the next band out, from red and from amber", () => {
    const e = ready(REAL());
    for (const [z, next] of [[-350, "AMBER"], [200, "GREEN"], [-900, "GREEN"]] as const) {
      e.step(stand(100, z), DT);
      const move = Math.ceil(e.frame.here.moveCm / 10) * 10;
      const side = z < -400 ? -1 : 1;
      e.step(stand(100, z + side * move), DT);
      expect(e.frame.here.band).toBe(next);
    }
  });
  it("the per-frame hint agrees with the spec's bisection to 1 cm", () => {
    const e = ready(REAL());
    for (let z = -1500; z <= 900; z += 37) {
      e.step(stand(250, z), DT);
      if (e.frame.here.band === "GREEN") continue;
      expect(Math.abs(e.moveHintByBisection() - e.frame.here.moveCm)).toBeLessThanOrEqual(1.01);
    }
  });
  it("past the poles it never claims to be clear", () => {
    const e = ready(REAL());
    e.step(stand(2300, 1500), DT);
    expect(e.frame.here.measured).toBe(false);
    expect(sp(e.frame.prompt)).toBe("8 m (26 ft) ladder. Not measured past the poles.");
    e.step(stand(1800, -400), DT);
    expect(e.frame.prompt).toContain("Not measured past the poles. Call your utility.");
    e.step(stand(1800, 300), DT);
    expect(e.frame.prompt).toContain("Amber");
    expect(e.frame.prompt).toContain("Not measured past the poles.");
  });
});

describe("headless C3: ladder length", () => {
  const extent = (e: ClearanceEngine) => {
    const p = e.frame.bands.amber.pos;
    let lo = Infinity, hi = -Infinity;
    for (let i = 2; i < e.frame.bands.amber.n * 3; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    return hi - lo;
  };
  it("6 m shrinks the amber mesh, 10 m grows it, each in well under 1 s", () => {
    const e = ready();
    const at8 = extent(e);
    const t0 = performance.now();
    e.setLadder(600);
    const ms = performance.now() - t0;
    const at6 = extent(e);
    e.setLadder(1000);
    const at10 = extent(e);
    console.log(`C3 amber extent 6/8/10 m: ${at6.toFixed(0)} / ${at8.toFixed(0)} / ${at10.toFixed(0)} cm, rebuild ${ms.toFixed(2)} ms`);
    expect(at6).toBeLessThan(at8);
    expect(at10).toBeGreaterThan(at8);
    expect(ms).toBeLessThan(1000);
  });
  it("cycles 8, 10, 6, 8 and ignores a length that is not offered", () => {
    const e = ready();
    const seen = [e.frame.ladderCm];
    for (let i = 0; i < 3; i++) { e.press("ladder"); seen.push(e.frame.ladderCm); }
    e.setLadder(777);
    expect(seen).toEqual([800, 1000, 600, 800]);
    expect(e.frame.ladderCm).toBe(800);
  });
  it("rebuilds bands only when something changed", () => {
    const e = ready();
    const v = e.frame.bandsVersion;
    for (let i = 0; i < 50; i++) e.step(stand(i, i), DT);
    e.setLadder(800);
    expect(e.frame.bandsVersion).toBe(v);
    e.setLadder(600);
    expect(e.frame.bandsVersion).toBe(v + 1);
  });
});

describe("headless C4: carry hum", () => {
  it("rises all the way in and peaks in red", () => {
    const e = ready(REAL());
    e.press("more");
    e.press("carry");
    expect(e.frame.carrying).toBe(true);
    expect(e.frame.prompt).toBe("");
    expect(e.frame.buttons).toEqual([]);
    let last = 0, start = NaN, redGain = 0;
    for (let z = 1100; z >= -350; z -= 1.5) {
      const f = e.step(stand(0, z, lookAt(v3(0, EYE, z), v3(0, EYE, z - 1))), DT);
      if (Number.isNaN(start)) start = f.hum.gain;
      expect(f.hum.gain).toBeGreaterThanOrEqual(last - 1e-12);
      expect(f.prompt).toBe("");
      last = f.hum.gain;
      if (f.here.band === "RED") redGain = f.hum.gain;
    }
    console.log(`C4 gain ${start.toFixed(3)} -> ${last.toFixed(3)}, pitch ${e.frame.hum.pitch.toFixed(3)}`);
    expect(start).toBe(0);
    expect(redGain).toBe(last);
    expect(last).toBeGreaterThan(0.99);
  });
  it("a pinch puts the ladder down, and the hum dies away", () => {
    const e = ready(REAL());
    e.setCarry(true);
    for (let i = 0; i < 120; i++) e.step(stand(0, -390), DT);
    expect(e.frame.hum.gain).toBeGreaterThan(0.99);
    const sightings = e.frame.markers.sightCount;
    e.pinch(rayTo(v3(0, EYE, 200), v3(0, 700, -400)));
    expect(e.frame.carrying).toBe(false);
    expect(e.frame.markers.sightCount).toBe(sightings);
    for (let i = 0; i < 120; i++) e.step(stand(0, -390), DT);
    expect(e.frame.hum.gain).toBeLessThan(0.001);
  });
  it("cannot carry before measuring, and looking straight down does not break it", () => {
    const e = new ClearanceEngine(0);
    e.setCarry(true);
    expect(e.frame.carrying).toBe(false);
    const r = ready(REAL());
    r.setCarry(true);
    const h = Math.SQRT1_2;
    expect(Number.isFinite(r.step(stand(0, 0, { x: -h, y: 0, z: 0, w: h }), DT).hum.gain)).toBe(true);
  });
});

describe("headless C5: what if it tips", () => {
  const drop = (z: number, L = 800) => {
    const e = ready(REAL());
    e.setLadder(L);
    e.step(stand(0, z), DT);
    const band = e.frame.here.band;
    e.press("more");
    expect(e.frame.buttons).toEqual(["carry", "tip"]);
    e.press("tip");
    let hit = NaN, landed = false;
    for (let t = DT; t < 6; t += DT) {
      const f = e.step(stand(0, z), DT);
      if (f.tip.contacted && Number.isNaN(hit)) hit = t;
      landed = landed || f.tip.landed;
    }
    return { band, hit, landed, active: e.frame.tip.active };
  };
  it("from amber it touches the sleeve within 3 s; from green it lands with no contact", () => {
    const a = drop(150);
    console.log(`C5 amber contact at ${a.hit.toFixed(2)} s`);
    expect(a.band).toBe("AMBER");
    expect(a.hit).toBeLessThan(3);
    expect(a.landed).toBe(false);
    const g = drop(1100);
    expect(g.band).toBe("GREEN");
    expect(g.hit).toBeNaN();
    expect(g.landed).toBe(true);
    expect(a.active || g.active).toBe(false);
  });
  it("does nothing before measuring, and changing ladder or undoing clears it", () => {
    expect(new ClearanceEngine(0).tip()).toBeNull();
    const e = ready(REAL());
    e.tip();
    e.setLadder(600);
    expect(e.frame.tip.active).toBe(false);
    e.tip();
    e.press("undo");
    expect(e.frame.tip.active).toBe(false);
  });
});

describe("headless FACE: MI FACE Case 26", () => {
  it("measured from head poses, the foot by the 4:1 rule (82 cm from the line) is red with a 10 m ladder", () => {
    const w = new TrueWire(v3(-1750, 0, 0), v3(1750, 0, 0), 690.9, 18000);
    const e = ready(w);
    e.setLadder(1000);
    e.step(stand(0, 82), DT);
    expect(e.frame.here.band).toBe("RED");
    expect(e.frame.prompt).toContain("Call your utility.");
  });
});

describe("headless BLIND", () => {
  it("raising the true wire 100 cm changes nothing until it is measured again", () => {
    const w = REAL();
    const e = ready(w);
    const before = Array.from(e.frame.wire.poly);
    const v = e.frame.wireVersion;
    w.low += 100;
    for (let i = 0; i < 60; i++) e.step(stand(0, i), DT);
    expect(Array.from(e.frame.wire.poly)).toEqual(before);
    expect(e.frame.wireVersion).toBe(v);
    for (let i = 0; i < 5; i++) e.undo();
    expect(e.frame.phase).toBe("poleA");
    measure(e, w);
    expect(Math.abs(low(e) - 790)).toBeLessThan(1);
  });
});

describe("engine details", () => {
  it("shows the arrow only in red or amber with the sleeve out of view, pointing the right way", () => {
    const e = ready(REAL());
    const pos = v3(0, EYE, 100);
    const at = (tx: number, ty: number, tz: number) => e.step({ pos, rot: lookAt(pos, v3(tx, ty, tz)) }, DT).offscreenArrow;
    expect(at(0, 690, -400).visible).toBe(false);
    expect(at(0, EYE, -400).visible).toBe(true);
    expect(Math.abs(at(0, EYE, -400).angle - Math.PI / 2)).toBeLessThan(0.05);
    expect(Math.cos(at(1000, EYE, 100).angle)).toBeLessThan(0);
    const far = v3(0, EYE, 2000);
    expect(e.step({ pos: far, rot: lookAt(far, v3(0, EYE, 3000)) }, DT).offscreenArrow.visible).toBe(false);
  });
  it("a flagged fit offers Undo and says so", () => {
    const e = new ClearanceEngine(0);
    measure(e, new TrueWire(), [0.2, 0.4, 0.6, 0.8]);
    e.pinch(rayTo(v3(0, EYE, 200), v3(0, 900, -400)));
    expect(e.frame.message).toBe("One sighting looks off. Undo it.");
    expect(e.frame.buttons).toEqual(["undo", "ladder"]);
  });
  it("the floor can move only before the first pole", () => {
    const e = new ClearanceEngine(0);
    e.setFloor(-50);
    e.pinch(rayTo(v3(0, 110, 0), v3(400, -50, 0)));
    e.setFloor(99);
    expect(e.frame.markers.bases[0].y).toBe(-50);
  });
  it("hides the hum and the arrow again after undoing out of ready", () => {
    const e = ready(REAL());
    e.setCarry(true);
    e.undo();
    expect(e.frame.carrying).toBe(false);
    expect(e.frame.phase).toBe("measuring");
    expect(e.step(stand(0, 0), DT).offscreenArrow.visible).toBe(false);
  });
});
