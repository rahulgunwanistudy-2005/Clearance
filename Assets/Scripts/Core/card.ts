import { Band } from "./clearance";
import { Phase } from "./measure";
import { metresDown, metresUp } from "./units";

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
  const ladder = `${Math.round(ladderCm / 100)} m ladder.`;
  const past = measured ? "" : " Not measured past the poles.";
  if (band === "RED") {
    return `${ladder} Red. Move ${metresUp(moveCm)} m from the line.${past} Call your utility.`;
  }
  if (band === "AMBER") {
    return `${ladder} Amber. A tip from here reaches the sleeve. Move ${metresUp(moveCm)} m from the line.${past}`;
  }
  if (!measured) return `${ladder} Not measured past the poles.`;
  return `${ladder} Clear of the 10 ft rule by ${metresDown(clearCm)} m (+/-${metresUp(errCm)})`;
}

/** At most two buttons at a time. "More" swaps the pair. */
export function cardButtons(phase: Phase, hasPinches: boolean, flagged: boolean, more: boolean): ButtonId[] {
  if (phase !== "ready") return hasPinches ? ["undo"] : [];
  if (flagged) return ["undo", "ladder"];
  return more ? ["carry", "tip"] : ["ladder", "more"];
}
