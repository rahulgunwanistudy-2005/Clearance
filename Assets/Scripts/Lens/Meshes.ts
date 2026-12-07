import { SpanFrame } from "../Core/span";
import { RED } from "./Tokens";

/** One scene object whose mesh is built in code. fade goes into texture0.x for the material. */
export class CodeMesh {
  readonly object: SceneObject;
  readonly visual: RenderMeshVisual;
  private readonly material: Material;
  private builder: MeshBuilder | null = null;
  /** Kept for setCounted, so a rebuild makes no new arrays (D56). */
  private vbuf: number[] = [];
  private ibuf: number[] = [];
  private vcap = 0;
  private icap = 0;

  constructor(parent: SceneObject, name: string, material: Material, color: vec4 = RED) {
    this.object = global.scene.createSceneObject(name);
    this.object.setParent(parent);
    this.visual = this.object.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    this.material = material.clone();
    this.visual.mainMaterial = this.material;
    this.setColor(color);
    this.object.enabled = false;
  }

  setColor(c: vec4): void {
    this.material.mainPass.baseColor = c;
  }

  /**
   * Replaces the mesh. An empty index list hides the object. With `span`, world points are
   * written in that span's own frame (x across the line, y above the floor, z back along it),
   * for an object placed at the span's first pole base and turned to it.
   * The builder is refilled in place, not made again: Lens Studio's JavaScript engine pays for
   * every allocation (PERF scenario).
   */
  set(pos: ArrayLike<number>, idx: number[], fade?: ArrayLike<number>, span?: SpanFrame): void {
    this.object.enabled = idx.length > 0;
    if (idx.length === 0) return;
    const n = pos.length / 3;
    const data = new Array<number>(n * 8);
    interleaveInto(data, pos, n, fade, span);
    this.upload(data, idx);
  }

  /**
   * Like set, for meshes rebuilt often: only the first n vertices and ni indices of the arrays
   * are used, and the data goes through buffers this mesh keeps, so a rebuild makes no new
   * arrays. The buffers only grow. Spare vertex slots copy vertex 0 and spare indices are 0,
   * a triangle with no area, so the spare draws nothing and moves no bounds.
   */
  setCounted(pos: ArrayLike<number>, n: number, idx: ArrayLike<number>, ni: number, fade?: ArrayLike<number>, span?: SpanFrame): void {
    this.object.enabled = ni > 0;
    if (ni === 0) return;
    if (n > this.vcap) {
      this.vcap = Math.max(n, this.vcap * 2, 64);
      this.vbuf = new Array<number>(this.vcap * 8);
    }
    if (ni > this.icap) {
      const want = Math.max(ni, this.icap * 2, 96);
      this.icap = want + ((3 - (want % 3)) % 3);
      this.ibuf = new Array<number>(this.icap);
    }
    const v = this.vbuf;
    interleaveInto(v, pos, n, fade, span);
    for (let k = n * 8; k < this.vcap * 8; k++) v[k] = v[k & 7];
    const ib = this.ibuf;
    for (let i = 0; i < ni; i++) ib[i] = idx[i];
    for (let i = ni; i < this.icap; i++) ib[i] = 0;
    this.upload(v, ib);
  }

  private upload(data: number[], idx: number[]): void {
    let b = this.builder;
    const fresh = b === null;
    if (b === null) {
      b = new MeshBuilder([
        { name: "position", components: 3 },
        { name: "normal", components: 3 },
        { name: "texture0", components: 2 },
      ]);
      b.topology = MeshTopology.Triangles;
      b.indexType = MeshIndexType.UInt16;
    } else {
      b.eraseIndices(0, b.getIndicesCount());
      b.eraseVertices(0, b.getVerticesCount());
    }
    b.appendVerticesInterleaved(data);
    b.appendIndices(idx);
    if (!b.isValid()) {
      print("Clearance: mesh not valid: " + this.object.name);
      return;
    }
    if (fresh) this.visual.mesh = b.getMesh();
    b.updateMesh();
    this.builder = b;
  }

  /** Adds triangles over new vertices: idx counts from the first of `pos`. For a draw-in. */
  appendMesh(pos: ArrayLike<number>, idx: number[]): void {
    const b = this.builder;
    if (!b || idx.length === 0) return;
    const base = b.getVerticesCount();
    if (base > 0) for (let i = 0; i < idx.length; i++) idx[i] += base;
    const n = pos.length / 3;
    const data = new Array<number>(n * 8);
    interleaveInto(data, pos, n);
    b.appendVerticesInterleaved(data);
    b.appendIndices(idx);
    b.updateMesh();
  }
}

/**
 * FadeRamp.png is two texels, black then white, sampled with linear filtering and clamp. Their
 * centres sit at u = 0.25 and 0.75, so u = 0.25 + 0.5 * fade blends the two. Black and white
 * read the same whether or not the texture is decoded as sRGB, and the blend is made after
 * decoding, so the fade is linear either way (D51).
 */
const RAMP_U0 = 0.25;
const RAMP_DU = 0.5;

/**
 * Writes n vertices into data: position, an up normal and the fade (as a ramp coordinate) in
 * texture0.x, 8 numbers per vertex.
 */
function interleaveInto(data: number[], pos: ArrayLike<number>, n: number, fade?: ArrayLike<number>, span?: SpanFrame): void {
  const ax = span ? span.A.x : 0, az = span ? span.A.z : 0, fy = span ? span.floorY : 0;
  const ux = span ? span.u.x : 0, uz = span ? span.u.z : 0, nx = span ? span.n.x : 0, nz = span ? span.n.z : 0;
  for (let i = 0; i < n; i++) {
    const k = i * 8;
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    if (span) {
      const dx = x - ax;
      const dz = z - az;
      data[k] = dx * nx + dz * nz;
      data[k + 1] = y - fy;
      data[k + 2] = -(dx * ux + dz * uz);
    } else {
      data[k] = x;
      data[k + 1] = y;
      data[k + 2] = z;
    }
    data[k + 3] = 0;
    data[k + 4] = 1;
    data[k + 5] = 0;
    data[k + 6] = RAMP_U0 + RAMP_DU * (fade ? fade[i] : 1);
    data[k + 7] = 0;
  }
}

/** A flat ring lying on the floor. */
export function ringMesh(radius: number, width: number, sides = 48): { pos: number[]; idx: number[] } {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (2 * Math.PI * i) / sides;
    pos.push(radius * Math.cos(a), 0, radius * Math.sin(a));
    pos.push((radius - width) * Math.cos(a), 0, (radius - width) * Math.sin(a));
    const k = i * 2;
    const n = ((i + 1) % sides) * 2;
    idx.push(k, k + 1, n, k + 1, n + 1, n);
  }
  return { pos, idx };
}

/** An upright cross, drawn in the xy plane. */
export function crossMesh(size: number, width: number): { pos: number[]; idx: number[] } {
  const s = size / 2;
  const w = width / 2;
  return {
    pos: [-s, -w, 0, s, -w, 0, s, w, 0, -s, w, 0, -w, -s, 0, w, -s, 0, w, s, 0, -w, s, 0],
    idx: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7],
  };
}

export function discMesh(radius: number, sides = 24): { pos: number[]; idx: number[] } {
  const pos = [0, 0, 0];
  const idx: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (2 * Math.PI * i) / sides;
    pos.push(radius * Math.cos(a), radius * Math.sin(a), 0);
    idx.push(0, i + 1, ((i + 1) % sides) + 1);
  }
  return { pos, idx };
}

export function chevronMesh(size: number): { pos: number[]; idx: number[] } {
  const s = size / 2;
  return { pos: [-s, s, 0, -s * 0.4, s, 0, s, 0, 0, s * 0.4, 0, 0, -s, -s, 0, -s * 0.4, -s, 0], idx: [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4] };
}

/** A box centred on its own middle. */
export function boxMesh(x: number, y: number, z: number): { pos: number[]; idx: number[] } {
  const a = x / 2, b = y / 2, c = z / 2;
  return {
    pos: [-a, -b, -c, a, -b, -c, a, b, -c, -a, b, -c, -a, -b, c, a, -b, c, a, b, c, -a, b, c],
    idx: [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 6, 2, 3, 7, 6, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3],
  };
}
