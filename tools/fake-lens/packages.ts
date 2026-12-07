// Fakes of the few package members the Lens uses. See studio.ts.
import { expect as vExpect } from "vitest";
import { FakeObject, clock, factories, frame, objects } from "./studio";

export const InteractorInputType = { LeftHand: 1, RightHand: 2, Mouse: 4 };
export const mouse = { isTriggering: false, currentInteractable: null as unknown };
export const IK = {
  HandInputData: { getHand: () => ({ isTracked: () => false, isPinching: () => false }) },
  InteractionManager: { getInteractorsByType: (t: number) => (t === InteractorInputType.Mouse ? [mouse] : []) },
};
export class Button {
  cbs: (() => void)[] = [];
  size: unknown;
  onTriggerUp = { add: (cb: () => void) => { this.cbs.push(cb); } };
  static getTypeName() { return "Button"; }
  setVariant() {}
  initialize() {}
}
factories["Button"] = () => new Button();
export class BackPlate {
  style = "";
  size: unknown;
  constructor(private o: FakeObject) {}
  getSceneObject() { return this.o; }
  static getTypeName() { return "BackPlate"; }
}
factories["BackPlate"] = (o) => new BackPlate(o);

export abstract class Scenario { static getTypeName() { return this.name; } abstract run(): Promise<void> }
export function scenariosIndex() {}
export const expect = vExpect;
export const findSceneObjectByName = (n: string) => objects.find((o) => o.name === n);
export const findInteractableByName = (n: string): FakeObject | undefined =>
  objects.find((o) => o.name === n && o.enabled && o.comps["Button"]);
export async function nextFrame() { frame(); }
export async function sleep(ms: number) { const end = clock() + ms / 1000; while (clock() < end) frame(); }
export class DefaultLeafInteractor {
  /** Like the real one: the pinch is aimed at the button, so the Lens must not count it. */
  async trigger(o: FakeObject) {
    mouse.currentInteractable = o;
    mouse.isTriggering = true;
    frame();
    for (const cb of o.comps["Button"].cbs) cb();
    mouse.isTriggering = false;
    mouse.currentInteractable = null;
    frame();
  }
}
