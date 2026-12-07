import { ButtonId } from "../Core/card";
import { ClearanceEngine, Frame, Pose } from "../Core/engine";
import { Ray } from "../Core/rays";
import { v3 } from "../Core/vec";
import { HeadView } from "./HeadView";
import { CodeMesh } from "./Meshes";
import { PinchInput } from "./PinchInput";
import { SoundView } from "./SoundView";
import { TipView } from "./TipView";
import { WorldView } from "./WorldView";

const REACH_CM = 6000;

/** Reads the head, feeds the engine, hands the result to the views. Holds no geometry. */
@component
export class ClearanceController extends BaseScriptComponent {
  @input
  @hint("The main camera object")
  cameraObject!: SceneObject;
  @input
  @hint("Unlit, additive, two-sided material with a Base Color")
  lineMaterial!: Material;
  @input
  @hint("Floor height in the preview, cm. On the glasses the first World Query hit replaces it")
  floorY: number = -160;
  @input
  @hint("Text size. 220 gives capitals about 2.2 cm tall on the card at 0.8 m (measured in the preview, D37)")
  textSize: number = 220;
  @input
  @hint("Font for the card and the signs. Atkinson Hyperlegible Next keeps 1, l, I and 0, O apart (D45)")
  font!: Font;
  @input humLow!: AudioTrackAsset;
  @input humHigh!: AudioTrackAsset;
  @input crackle!: AudioTrackAsset;
  @input thud!: AudioTrackAsset;
  @input chime!: AudioTrackAsset;

  /** Read by LEAF tests. */
  pinchCount = 0;
  /** Which route placed each pole base: "floor plane" or "World Query". */
  readonly basePaths: string[] = [];

  private engine!: ClearanceEngine;
  private world!: WorldView;
  private head!: HeadView;
  private tip!: TipView;
  private sound!: SoundView;
  private pinches!: PinchInput;
  private hitTest: HitTestSession | null = null;
  private override: { pos: vec3; rot: quat } | null = null;
  private readonly pose: Pose = { pos: v3(), rot: { x: 0, y: 0, z: 0, w: 1 } };
  private pos = new vec3(0, 0, 0);
  private rot = quat.quatIdentity();
  private peakMs = 0;
  /** Where the longest frame went, whole ms: engine step, world views, head views, the rest. */
  readonly peakParts = [0, 0, 0, 0];
  private readonly covers = (pts: vec3[]): boolean => this.head.covers(pts);

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.begin());
  }

  get lastFrame(): Frame {
    return this.engine.frame;
  }
  get sleeveObject(): SceneObject {
    return this.world.sleeve.object;
  }
  get bandMeshes(): { red: CodeMesh; amber: CodeMesh } {
    return this.world.bands;
  }
  get hum(): { gain: number; pitch: number } {
    return this.sound.hum;
  }
  get cardText(): string {
    return this.head.line.text;
  }
  get sparksVisible(): boolean {
    return this.tip.sparks.object.enabled;
  }
  get commands(): ClearanceEngine {
    return this.engine;
  }

  setPoseOverride(pos: vec3, rot: quat): void {
    this.override = { pos, rot };
    this.readPose();
  }

  clearPoseOverride(): void {
    this.override = null;
  }

  /** A pinch along the current view. Tests call this; hands reach it through PinchInput. */
  pinchNow(): void {
    this.pinchCount++;
    const f = this.rot.multiplyVec3(new vec3(0, 0, -1));
    const ray: Ray = { o: v3(this.pos.x, this.pos.y, this.pos.z), d: v3(f.x, f.y, f.z) };
    const phase = this.engine.frame.phase;
    const wantsBase = phase === "poleA" || phase === "poleB";
    if (!wantsBase || this.override !== null || this.hitTest === null) {
      if (this.engine.pinch(ray) && wantsBase) this.note("floor plane");
      return;
    }
    const end = new vec3(this.pos.x + f.x * REACH_CM, this.pos.y + f.y * REACH_CM, this.pos.z + f.z * REACH_CM);
    this.hitTest.hitTest(this.pos, end, (hit) => {
      if (!hit) {
        if (this.engine.pinch(ray)) this.note("floor plane");
        return;
      }
      if (phase === "poleA") this.engine.setFloor(hit.position.y);
      if (this.engine.pinch(ray, v3(hit.position.x, hit.position.y, hit.position.z))) this.note("World Query");
    });
  }

  /**
   * Presses a card button the way a hand would, with the button's press mark. The demo director
   * uses it. False if that button is not on the card.
   */
  pressCard(id: ButtonId): boolean {
    if (this.head.buttonAt(id) === null) return false;
    this.engine.press(id);
    return true;
  }

  private note(path: string): void {
    this.basePaths.push(path);
    print("Clearance: pole base from " + path);
  }

  private begin(): void {
    const root = this.getSceneObject();
    this.engine = new ClearanceEngine(this.floorY);
    this.world = new WorldView(root, this.lineMaterial, this.textSize, this.font);
    this.head = new HeadView(root, this.lineMaterial, this.textSize, this.font, (id) => this.engine.press(id));
    this.tip = new TipView(root, this.lineMaterial);
    this.sound = new SoundView(root, this.humLow, this.humHigh, this.crackle, this.thud, this.chime);
    this.pinches = new PinchInput();
    if (!global.deviceInfoSystem.isEditor()) this.startWorldQuery();
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  private startWorldQuery(): void {
    const module = require("LensStudio:WorldQueryModule") as WorldQueryModule;
    const options = HitTestSessionOptions.create();
    options.filter = true;
    this.hitTest = module.createHitTestSessionWithOptions(options);
  }

  private readPose(): void {
    if (this.override) {
      this.pos = this.override.pos;
      this.rot = this.override.rot;
    } else {
      const t = this.cameraObject.getTransform();
      this.pos = t.getWorldPosition();
      this.rot = t.getWorldRotation();
    }
    const p = this.pose;
    p.pos.x = this.pos.x;
    p.pos.y = this.pos.y;
    p.pos.z = this.pos.z;
    p.rot.x = this.rot.x;
    p.rot.y = this.rot.y;
    p.rot.z = this.rot.z;
    p.rot.w = this.rot.w;
  }

  /** Longest frame update since resetPeakMs(), whole ms (Date.now). Read by the PERF scenario. */
  get peakUpdateMs(): number {
    return this.peakMs;
  }
  resetPeakMs(): void {
    this.peakMs = 0;
    for (let i = 0; i < 4; i++) this.peakParts[i] = 0;
  }

  private tick(): void {
    const t0 = Date.now();
    const dt = getDeltaTime();
    this.readPose();
    if (this.pinches.update(getTime())) this.pinchNow();
    const f = this.engine.step(this.pose, dt);
    const t1 = Date.now();
    this.world.render(f, dt, this.pos, this.head.topAngle);
    const t2 = Date.now();
    this.head.render(f, this.pos, this.rot, dt, this.pinches.aimedUi);
    const t3 = Date.now();
    this.world.yieldToArrow(this.covers);
    this.tip.render(f, dt);
    this.sound.render(f);
    const t4 = Date.now();
    const ms = t4 - t0;
    if (ms > this.peakMs) {
      this.peakMs = ms;
      this.peakParts[0] = t1 - t0;
      this.peakParts[1] = t2 - t1;
      this.peakParts[2] = t3 - t2;
      this.peakParts[3] = t4 - t3;
    }
  }
}
