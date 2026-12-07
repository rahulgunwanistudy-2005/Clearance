import { describe, expect, it } from "vitest";
import { PressDetector } from "../../Assets/Scripts/Core/press";
import { MAX_RINGS, RING_SIDES, sleeveMesh } from "../../Assets/Scripts/Core/sleeve";
import { flatWire, sagWire } from "./helpers";

describe("press detector", () => {
  it("fires once per press, however long it is held", () => {
    const d = new PressDetector();
    const got = [false, true, true, true, false].map((h, i) => d.update(h, false, i));
    expect(got).toEqual([false, true, false, false, false]);
  });
  it("ignores a second press inside 250 ms and takes one after it", () => {
    const d = new PressDetector();
    expect(d.update(true, false, 0)).toBe(true);
    d.update(false, false, 0.1);
    expect(d.update(true, false, 0.2)).toBe(false);
    d.update(false, false, 0.25);
    expect(d.update(true, false, 0.3)).toBe(true);
  });
  it("a press that starts on a button never counts, even if it slides off", () => {
    const d = new PressDetector();
    expect(d.update(true, true, 0)).toBe(false);
    expect(d.update(true, false, 1)).toBe(false);
  });
});

describe("sleeve mesh", () => {
  const dist = (w: ReturnType<typeof sagWire>, x: number, y: number, z: number) => {
    let best = Infinity;
    for (let i = 0; i < w.count; i++) {
      best = Math.min(best, Math.hypot(x - w.poly[i * 3], y - w.poly[i * 3 + 1], z - w.poly[i * 3 + 2]));
    }
    return best;
  };
  it("every ring corner sits at the sleeve radius from the wire", () => {
    const w = sagWire(3500, 690, 18000);
    const m = sleeveMesh(w, 400, 2);
    for (let i = 0; i < m.rings * RING_SIDES * 3; i++) {
      const d = dist(w, m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]);
      expect(d).toBeGreaterThan(398);
      expect(d).toBeLessThan(404);
    }
  });
  it("rings are 150 cm apart (D57) and every index is in range", () => {
    const m = sleeveMesh(flatWire(700, 3500), 400);
    expect(m.rings).toBe(24);
    expect(m.ringIdx.length).toBe(m.rings * m.perRing);
    const n = m.pos.length / 3;
    for (const i of [...m.ringIdx, ...m.hairIdx]) expect(i < n && i >= 0).toBe(true);
  });
  it("a very long span still fits a 16-bit mesh", () => {
    const m = sleeveMesh(flatWire(700, 100000), 400);
    expect(m.rings).toBe(MAX_RINGS);
    expect(m.pos.length / 3).toBeLessThan(65536);
  });
});
