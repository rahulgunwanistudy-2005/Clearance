// Light only: on an additive display black is clear, so every colour is emitted light.
export const RED = new vec4(1.0, 0.16, 0.13, 1);
export const AMBER = new vec4(1.0, 0.66, 0.08, 1);
export const GREEN = new vec4(0.35, 1.0, 0.72, 1);
export const WHITE = new vec4(0.95, 0.97, 1.0, 1);

export function dim(c: vec4, k: number): vec4 {
  return new vec4(c.x * k, c.y * k, c.z * k, k);
}

export function bandColor(band: "GREEN" | "AMBER" | "RED"): vec4 {
  return band === "RED" ? RED : band === "AMBER" ? AMBER : GREEN;
}
