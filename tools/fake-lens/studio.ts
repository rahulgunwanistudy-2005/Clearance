// A small fake of Lens Studio, so the Lens files can be run in Node to catch mistakes.
// It is NOT Lens Studio and nothing here counts as a LEAF result.
/* eslint-disable */
const g = globalThis as any;

class Vec3 {
  constructor(public x: number, public y: number, public z: number) {}
  get length() { return Math.hypot(this.x, this.y, this.z); }
  add(v: Vec3) { return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z); }
  sub(v: Vec3) { return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z); }
  uniformScale(k: number) { return new Vec3(this.x * k, this.y * k, this.z * k); }
  static up() { return new Vec3(0, 1, 0); }
  static forward() { return new Vec3(0, 0, 1); }
}
const cross = (a: Vec3, b: Vec3) => new Vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const unit = (a: Vec3) => a.uniformScale(1 / a.length);

class Quat {
  // Lens Studio's own order: w first.
  constructor(public w: number, public x: number, public y: number, public z: number) {}
  static quatIdentity() { return new Quat(1, 0, 0, 0); }
  static angleAxis(a: number, v: Vec3) {
    const s = Math.sin(a / 2);
    return new Quat(Math.cos(a / 2), v.x * s, v.y * s, v.z * s);
  }
  /** +Z faces forward. */
  static lookAt(forward: Vec3, up: Vec3) {
    const z = unit(forward), x = unit(cross(up, z)), y = cross(z, x);
    const t = x.x + y.y + z.z;
    let q: Quat;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = new Quat(s / 4, (y.z - z.y) / s, (z.x - x.z) / s, (x.y - y.x) / s); }
    else if (x.x > y.y && x.x > z.z) { const s = Math.sqrt(1 + x.x - y.y - z.z) * 2; q = new Quat((y.z - z.y) / s, s / 4, (y.x + x.y) / s, (z.x + x.z) / s); }
    else if (y.y > z.z) { const s = Math.sqrt(1 + y.y - x.x - z.z) * 2; q = new Quat((z.x - x.z) / s, (y.x + x.y) / s, s / 4, (z.y + y.z) / s); }
    else { const s = Math.sqrt(1 + z.z - x.x - y.y) * 2; q = new Quat((x.y - y.x) / s, (z.x + x.z) / s, (z.y + y.z) / s, s / 4); }
    return q;
  }
  multiply(b: Quat) {
    return new Quat(
      this.w * b.w - this.x * b.x - this.y * b.y - this.z * b.z,
      this.w * b.x + this.x * b.w + this.y * b.z - this.z * b.y,
      this.w * b.y - this.x * b.z + this.y * b.w + this.z * b.x,
      this.w * b.z + this.x * b.y - this.y * b.x + this.z * b.w);
  }
  /** Unit quaternions only, as Lens hands out. */
  invert() { return new Quat(this.w, -this.x, -this.y, -this.z); }
  multiplyVec3(v: Vec3) {
    const q = new Vec3(this.x, this.y, this.z);
    const t = cross(q, v).uniformScale(2);
    return v.add(t.uniformScale(this.w)).add(cross(q, t));
  }
}

class Transform {
  p = new Vec3(0, 0, 0); r = Quat.quatIdentity(); s = new Vec3(1, 1, 1);
  getWorldPosition() { return this.p; } setWorldPosition(v: Vec3) { this.p = v; } setLocalPosition(v: Vec3) { this.p = v; }
  getWorldRotation() { return this.r; } setWorldRotation(q: Quat) { this.r = q; } setLocalScale(v: Vec3) { this.s = v; }
}
export const objects: FakeObject[] = [];
export class FakeObject {
  enabled = true; parent: FakeObject | null = null; comps: Record<string, any> = {}; t = new Transform();
  constructor(public name: string) { objects.push(this); }
  setParent(p: FakeObject) { this.parent = p; }
  getTransform() { return this.t; }
  getComponent(n: string) { return this.comps[n] ?? null; }
  createComponent(n: string) {
    const made = factories[n];
    if (!made) throw new Error("fake has no component " + n);
    const c = made(this);
    this.comps[n] = c;
    return c;
  }
}
export const factories: Record<string, (o: FakeObject) => any> = {
  "Component.RenderMeshVisual": () => ({}),
  "Component.Text": (o) => ({
    text: "", size: 0, textFill: { color: null }, layoutRect: null, horizontalOverflow: 0, lineSpacing: 1, font: null, getSceneObject: () => o,
    // Rough wrap: letter width and line height per unit of size, measured in the 5.25.1 preview at size 220.
    getBoundingBox(this: any) {
      const w = this.layoutRect ? this.layoutRect.right - this.layoutRect.left : Infinity;
      const lines = Math.max(1, Math.ceil((this.text.length * this.size * 0.0096) / w));
      const h = lines * this.size * 0.0284 * this.lineSpacing;
      return { left: -Math.min(w, 99) / 2, right: Math.min(w, 99) / 2, bottom: -h / 2, top: h / 2 };
    },
  }),
  "Component.AudioComponent": () => ({
    playing: false, volume: 1, spatialAudio: { positionEffect: {}, distanceEffect: {} },
    play(this: any) { this.playing = true; }, stop(this: any) { this.playing = false; }, isPlaying(this: any) { return this.playing; },
  }),
};

class Builder {
  topology: any; indexType: any; v: number[] = []; i: number[] = [];
  constructor(private layout: any[]) {}
  mesh: any = { aabbMin: new Vec3(0, 0, 0), aabbMax: new Vec3(0, 0, 0) };
  appendVerticesInterleaved(d: number[]) { for (const n of d) this.v.push(n); }
  appendIndices(d: number[]) { for (const n of d) this.i.push(n); }
  getVerticesCount() { return this.v.length / this.layout.reduce((a, l) => a + l.components, 0); }
  getIndicesCount() { return this.i.length; }
  eraseVertices(from: number, to: number) {
    const per = this.layout.reduce((a, l) => a + l.components, 0);
    this.v.splice(from * per, (to - from) * per);
  }
  eraseIndices(from: number, to: number) { this.i.splice(from, to - from); }
  isValid() {
    const per = this.layout.reduce((a, l) => a + l.components, 0);
    const n = this.v.length / per;
    return Number.isInteger(n) && n < 65536 && this.v.every(Number.isFinite) && this.i.every((k) => k >= 0 && k < n);
  }
  getMesh() { return this.mesh; }
  updateMesh() {
    if (!this.isValid()) throw new Error("bad mesh");
    // Lens Studio 5.25.1 bounds always take in the origin (D36), so the fake starts from 0 too.
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (let k = 0; k < this.v.length; k += 8) for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], this.v[k + c]); hi[c] = Math.max(hi[c], this.v[k + c]);
    }
    this.mesh.aabbMin = new Vec3(lo[0], lo[1], lo[2]);
    this.mesh.aabbMax = new Vec3(hi[0], hi[1], hi[2]);
    this.mesh.triangles = this.i.length / 3;
    this.mesh.vertices = this.v;
    const v = this.v;
    this.mesh.getVertexDataForAttribute = (name: string) => {
      if (name !== "position") throw new Error("fake has only position");
      const out = new Float32Array((v.length / 8) * 3);
      for (let k = 0, j = 0; k < v.length; k += 8) { out[j++] = v[k]; out[j++] = v[k + 1]; out[j++] = v[k + 2]; }
      return out;
    };
  }
}

export const DT = 1 / 60;
let now = 0;
const starts: (() => void)[] = [];
const updates: (() => void)[] = [];
export const logs: string[] = [];

export function frame(): void {
  while (starts.length) starts.shift()!();
  now += DT;
  for (const u of updates) u();
}
export const clock = () => now;

class Base {
  static getTypeName() { return this.name; }
  constructor(private owner: FakeObject) {}
  getSceneObject() { return this.owner; }
  createEvent(n: string) { return { bind: (cb: () => void) => { (n === "OnStartEvent" ? starts : updates).push(cb); } }; }
}
class Mat { mainPass = { baseColor: null }; clone() { return new Mat(); } }
g.vec3 = Vec3;
g.vec4 = class { constructor(public x: number, public y: number, public z: number, public w: number) {} };
g.quat = Quat;
g.Material = Mat;
g.MeshBuilder = Builder;
g.MeshTopology = { Triangles: 0 };
g.Rect = { create: (left: number, right: number, bottom: number, top: number) => ({ left, right, bottom, top }) };
g.HorizontalOverflow = { Overflow: 0, Truncate: 1, Wrap: 2 };
g.HorizontalAlignment = { Left: 0, Center: 1, Right: 2 };
g.vec2 = class { constructor(public x: number, public y: number) {} };
g.MeshIndexType = { UInt16: 1 };
g.Audio = { PlaybackMode: { LowLatency: 1 } };
g.BaseScriptComponent = Base;
g.component = () => {};
g.input = () => {};
g.hint = () => () => {};
g.print = (s: string) => logs.push(s);
g.getDeltaTime = () => DT;
g.getTime = () => now;
g.global = { scene: { createSceneObject: (n: string) => new FakeObject(n) }, deviceInfoSystem: { isEditor: () => true } };

/** Adds a script component to an object, filling its inputs, and wakes it. */
export function attach(o: FakeObject, cls: any, inputs: Record<string, unknown>): any {
  const c = new cls(o);
  Object.assign(c, inputs);
  o.comps[cls.getTypeName()] = c;
  if (c.onAwake) c.onAwake();
  return c;
}
export const material = () => new Mat();
