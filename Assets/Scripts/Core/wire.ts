import { Catenary, evalCatenary, makeCatenary } from "./catenary";
import { SpanFrame, makeSpan } from "./span";

/** The fitted wire: shape, frame, and the polyline every distance query uses. */
export interface Wire {
  frame: SpanFrame;
  cat: Catenary;
  poly: Float64Array;
  count: number;
}

export function makeWire(samples: number): Wire {
  return { frame: makeSpan(), cat: makeCatenary(), poly: new Float64Array(samples * 3), count: samples };
}

/** Refreshes the polyline after frame or cat changed. */
export function sampleWire(w: Wire): Wire {
  const f = w.frame;
  for (let i = 0; i < w.count; i++) {
    const s = (f.S * i) / (w.count - 1);
    w.poly[i * 3] = f.A.x + f.u.x * s;
    w.poly[i * 3 + 1] = f.floorY + evalCatenary(w.cat, s);
    w.poly[i * 3 + 2] = f.A.z + f.u.z * s;
  }
  return w;
}
