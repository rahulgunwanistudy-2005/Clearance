// All lengths are centimetres. Values come from docs/kit/ENGINE_SPEC.md section 1.

export interface Config {
  ruleCm: number;
  kSigma: number;
  sagAllowCm: number;
  aimSigmaDeg: number;
  minBaselineCm: number;
  minGrazeDeg: number;
  baseMinDownDeg: number;
  baseMaxRangeCm: number;
  wireMinY: number;
  wireMaxY: number;
  spanOverhang: number;
  stations: number;
  polySamples: number;
  mcSamples: number;
  mcSeed: number;
  rmsFlagCm: number;
  carryFwdCm: number;
}

/** 10 ft. OSHA minimum for unqualified persons near lines up to 50 kV. */
export const RULE_CM = 304.8;
export const LADDERS_CM = [600, 800, 1000];
export const DEFAULT_LADDER_CM = 800;
export const MIN_SIGHTINGS = 3;
export const MAX_SIGHTINGS = 5;
export const GRAVITY_CM = 981;

export function defaultConfig(): Config {
  return {
    ruleCm: RULE_CM,
    kSigma: 2,
    sagAllowCm: 30,
    aimSigmaDeg: 0.75,
    minBaselineCm: 300,
    minGrazeDeg: 15,
    baseMinDownDeg: 5,
    baseMaxRangeCm: 6000,
    wireMinY: 250,
    wireMaxY: 4000,
    spanOverhang: 0.25,
    stations: 33,
    polySamples: 64,
    mcSamples: 300,
    mcSeed: 20261207,
    rmsFlagCm: 30,
    carryFwdCm: 30,
  };
}
