declare module "UIKit.lspkg/Scripts/BackPlate" {
  export class BackPlate extends BaseScriptComponent {
    style: string;
    size: vec2;
  }
}
declare module "UIKit.lspkg/Scripts/Components/Button/Button" {
  export class Button extends BaseScriptComponent {
    setVariant(v: { theme: string; shape: string; style: string }): void;
    size: vec3;
    initialize(): void;
    readonly onTriggerUp: { add(cb: () => void): void };
  }
}
declare module "InteractionKit.lspkg/Core/Interactor/Interactor" {
  export enum InteractorInputType { LeftHand, RightHand, Mouse }
  export interface Interactor { currentInteractable: unknown | null; isTriggering: boolean }
}
declare module "InteractionKit.lspkg/IK" {
  import { Interactor, InteractorInputType } from "InteractionKit.lspkg/Core/Interactor/Interactor";
  export const IK: {
    HandInputData: { getHand(side: "left" | "right"): { isTracked(): boolean; isPinching(): boolean } };
    InteractionManager: { getInteractorsByType(t: InteractorInputType): Interactor[] };
  };
}
declare module "Leaf.lspkg/Scenarios/scenario/Scenario" {
  export abstract class Scenario extends BaseScriptComponent { abstract run(): Promise<void> }
}
declare module "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata" {
  export interface ScenarioMetadata { id: string; typename: string }
}
declare module "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator" {
  export function scenariosIndex(t: any, k: string): void;
}
declare module "Leaf.lspkg/Utils/common/Utils" {
  export function findSceneObjectByName(name: string): SceneObject;
  export function sleep(ms: number): Promise<void>;
  export function nextFrame(): Promise<void>;
}
declare module "Leaf.lspkg/Utils/common/Expect" {
  interface Checks { toBe(v: unknown): void; toBeGreaterThan(v: number): void; toBeLessThan(v: number): void; toBeTruthy(): void; toBeFalsy(): void; toBeCloseTo(v: number, d?: number): void }
  export function expect(v: unknown): Checks & { not: Checks };
}
declare module "Leaf.lspkg/Interactors/InteractableUtils" {
  export function findInteractableByName(name: string): unknown;
}
declare module "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor" {
  export class DefaultLeafInteractor { trigger(target: unknown): Promise<void> }
}
