import { Band } from "./clearance";
import { Phase } from "./measure";
import { CM_PER_FT, feetDown, feetUp, metresDown, metresUp } from "./units";

/** No-break space. */
export const NB = "\u00a0";

export type ButtonId = "undo" | "ladder" | "more" | "carry" | "tip";

export interface CardState {
  line: string;
  buttons: ButtonId[];
}

export function measurePrompt(phase: Phase, sightings: number): string {
  if (phase === "poleA") return "Look at the foot of a pole and pinch";
  if (phase === "poleB") return "Now the other pole";
  return `Look at the wire and pinch (${Math.min(sightings + 1, 3)} of 3)`;
}

export function readyLine(
  ladderCm: number, band: Band, measured: boolean, moveCm: number, clearCm: number, errCm: number
): string {
  // Metres first, feet in brackets. Moves and error bars round up, clearances round down.
  // A no-break space joins each number to its unit, so the wrapped card line never strands "ft".
  const ladder = `${Math.round(ladderCm / 100)}${NB}m (${Math.round(ladderCm / CM_PER_FT)}${NB}ft) ladder.`;
  const move = `${metresUp(moveCm)}${NB}m (${feetUp(moveCm)}${NB}ft)`;
  const past = measured ? "" : " Not measured past the poles.";
  if (band === "RED") {
    return `${ladder} Red. Move ${move} from the line.${past} Call your utility.`;
  }
  if (band === "AMBER") {
    return `${ladder} Amber. A tip from here reaches the sleeve. Move ${move} from the line.${past}`;
  }
  if (!measured) return `${ladder} Not measured past the poles.`;
  // The margin is measured past a sleeve that already holds 2 sigma (D16), so the +/- is not to
  // be taken off it again. The card says so, or a +/- larger than the margin reads as a maybe.
  return `${ladder} Clear of the 10${NB}ft rule by ${metresDown(clearCm)}${NB}m (${feetDown(clearCm)}${NB}ft) ` +
    `(+/-${metresUp(errCm)}${NB}m, ${feetUp(errCm)}${NB}ft, already counted)`;
}

/** At most two buttons at a time. "More" swaps the pair. */
export function cardButtons(phase: Phase, hasPinches: boolean, flagged: boolean, more: boolean): ButtonId[] {
  if (phase !== "ready") return hasPinches ? ["undo"] : [];
  if (flagged) return ["undo", "ladder"];
  return more ? ["carry", "tip"] : ["ladder", "more"];
}
