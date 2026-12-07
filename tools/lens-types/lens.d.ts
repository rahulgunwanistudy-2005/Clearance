// NOT the official Lens Studio typings. A short hand-written list of the members this
// project uses, taken from the public docs and Snap's sample code, so the Lens files can
// be type-checked without Lens Studio. Re-check against Support/ once it is installed.
declare class vec3 {
  constructor(x: number, y: number, z: number);
  x: number; y: number; z: number; length: number;
  add(v: vec3): vec3; sub(v: vec3): vec3; uniformScale(k: number): vec3; distance(v: vec3): number; normalize(): vec3;
  static up(): vec3; static forward(): vec3; static right(): vec3;
}
declare class vec4 { constructor(x: number, y: number, z: number, w: number); x: number; y: number; z: number; w: number }
declare class quat {
  x: number; y: number; z: number; w: number;
  multiply(q: quat): quat; multiplyVec3(v: vec3): vec3; invert(): quat;
  static quatIdentity(): quat; static lookAt(forward: vec3, up: vec3): quat; static angleAxis(a: number, axis: vec3): quat;
}
declare class Transform {
  getWorldPosition(): vec3; setWorldPosition(v: vec3): void; setLocalPosition(v: vec3): void;
  getWorldRotation(): quat; setWorldRotation(q: quat): void; setLocalScale(v: vec3): void; setWorldScale(v: vec3): void;
}
declare class SceneObject {
  name: string; enabled: boolean;
  setParent(p: SceneObject): void; getTransform(): Transform;
  createComponent(type: string): any; getComponent(type: string): any;
}
declare class RenderMesh { aabbMin: vec3; aabbMax: vec3; getVertexDataForAttribute(name: string): Float32Array }
declare class Material { clone(): Material; mainPass: { baseColor: vec4 } }
declare class RenderMeshVisual { mesh: RenderMesh; mainMaterial: Material }
declare class vec2 { constructor(x: number, y: number); x: number; y: number }
declare class Rect { left: number; right: number; bottom: number; top: number; static create(l: number, r: number, b: number, t: number): Rect }
declare enum HorizontalOverflow { Overflow, Truncate, Wrap }
declare enum HorizontalAlignment { Left, Center, Right }
declare class Text {
  text: string; size: number; textFill: { color: vec4 }; layoutRect: Rect; horizontalOverflow: HorizontalOverflow; horizontalAlignment: HorizontalAlignment; lineSpacing: number; font: Font;
  getBoundingBox(): Rect; getSceneObject(): SceneObject;
}
declare class AudioTrackAsset {}
declare class Font {}
declare namespace Audio { enum PlaybackMode { LowPower, LowLatency } }
declare class AudioComponent {
  audioTrack: AudioTrackAsset; volume: number; playbackMode: Audio.PlaybackMode;
  readonly spatialAudio: { enabled: boolean; readonly positionEffect: { enabled: boolean }; readonly distanceEffect: { enabled: boolean } };
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare enum MeshTopology { Triangles }
declare enum MeshIndexType { None, UInt16 }
declare class MeshBuilder {
  constructor(layout: any[]);
  topology: MeshTopology; indexType: MeshIndexType;
  appendVerticesInterleaved(v: number[]): void; appendIndices(i: number[]): void;
  isValid(): boolean; getMesh(): RenderMesh; updateMesh(): void;
  getVerticesCount(): number; getIndicesCount(): number;
  eraseVertices(from: number, to: number): void; eraseIndices(from: number, to: number): void;
}
declare class HitTestSession { hitTest(a: vec3, b: vec3, cb: (hit: { position: vec3; normal: vec3 } | null) => void): void }
declare class HitTestSessionOptions { static create(): HitTestSessionOptions; filter: boolean }
declare interface WorldQueryModule { createHitTestSessionWithOptions(o: HitTestSessionOptions): HitTestSession }
declare class BaseScriptComponent {
  getSceneObject(): SceneObject;
  createEvent(name: string): { bind(cb: () => void): void };
  static getTypeName(): string;
}
declare function component(t: any): void;
declare function input(t: any, k: string): void;
declare function hint(s: string): (t: any, k: string) => void;
declare function print(s: string): void;
declare function require(s: string): unknown;
declare function getDeltaTime(): number;
declare function getTime(): number;
declare namespace global {
  const scene: { createSceneObject(name: string): SceneObject };
  const deviceInfoSystem: { isEditor(): boolean };
}
