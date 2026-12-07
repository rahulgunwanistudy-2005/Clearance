import { InteractorInputType } from "InteractionKit.lspkg/Core/Interactor/Interactor";
import { IK } from "InteractionKit.lspkg/IK";
import { PressDetector } from "../Core/press";

/** Pinches from either hand, or the mouse in preview. Pinches aimed at a button do not count. */
export class PinchInput {
  private readonly right = new PressDetector();
  private readonly left = new PressDetector();
  private readonly mouse = new PressDetector();
  /** The UI element a hand or the mouse is aimed at this frame, or null. Set by update. */
  aimedUi: SceneObject | null = null;

  /** True on the frame a free pinch starts. */
  update(now: number): boolean {
    this.aimedUi = null;
    const r = this.hand("right", InteractorInputType.RightHand, this.right, now);
    const l = this.hand("left", InteractorInputType.LeftHand, this.left, now);
    const m = global.deviceInfoSystem.isEditor() && this.mousePressed(now);
    return r || l || m;
  }

  private hand(side: "right" | "left", type: InteractorInputType, det: PressDetector, now: number): boolean {
    const h = IK.HandInputData.getHand(side);
    const held = h.isTracked() && h.isPinching();
    return det.update(held, this.aimsAtUi(type), now);
  }

  private mousePressed(now: number): boolean {
    const list = IK.InteractionManager.getInteractorsByType(InteractorInputType.Mouse);
    const held = !!list && list.length > 0 && list[0].isTriggering;
    return this.mouse.update(held, this.aimsAtUi(InteractorInputType.Mouse), now);
  }

  private aimsAtUi(type: InteractorInputType): boolean {
    const list = IK.InteractionManager.getInteractorsByType(type);
    const target = !!list && list.length > 0 ? list[0].currentInteractable : null;
    if (!target) return false;
    // The interactable is a component; its object is the button's.
    const c = target as { getSceneObject?: () => SceneObject };
    if (!this.aimedUi) this.aimedUi = c.getSceneObject ? c.getSceneObject() : (target as unknown as SceneObject);
    return true;
  }
}
