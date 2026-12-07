export const CM_PER_FT = 30.48;

/** "3.0 m (10 ft)" */
export function metresFeet(cm: number): string {
  return `${metres(cm)} m (${Math.round(cm / CM_PER_FT)} ft)`;
}

/** One decimal, in metres. */
export function metres(cm: number): string {
  return (cm / 100).toFixed(1);
}

/** Rounds a distance still to walk up, so following it always reaches the line. */
export function metresUp(cm: number): string {
  return (Math.ceil(cm / 10 - 1e-9) / 10).toFixed(1);
}

/** Whole feet, rounded up: for a distance still to walk or an error bar. */
export function feetUp(cm: number): number {
  return Math.ceil(cm / CM_PER_FT - 1e-9);
}

/** Whole feet, rounded down: for a clearance. */
export function feetDown(cm: number): number {
  return Math.floor(cm / CM_PER_FT + 1e-9);
}

/** Rounds a clearance down, so it is never overstated. */
export function metresDown(cm: number): string {
  return (Math.floor(cm / 10 + 1e-9) / 10).toFixed(1);
}
