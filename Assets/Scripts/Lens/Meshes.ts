import { RED } from "./Tokens";

/** One scene object whose mesh is built in code. fade goes into texture0.x for the material. */
export class CodeMesh {
  readonly object: SceneObject;
  readonly visual: RenderMeshVisual;
  private readonly material: Material;
  private builder: MeshBuilder | null = null;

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

  /** Replaces the mesh. An empty index list hides the object. */
  set(pos: ArrayLike<number>, idx: number[], fade?: ArrayLike<number>): void {
    this.object.enabled = idx.length > 0;
    if (idx.length === 0) return;
    const b = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3 },
      { name: "texture0", components: 2 },
    ]);
    b.topology = MeshTopology.Triangles;
    b.indexType = MeshIndexType.UInt16;
    const n = pos.length / 3;
    const data = new Array<number>(n * 8);
    for (let i = 0; i < n; i++) {
      const k = i * 8;
      data[k] = pos[i * 3];
      data[k + 1] = pos[i * 3 + 1];
      data[k + 2] = pos[i * 3 + 2];
      data[k + 3] = 0;
      data[k + 4] = 1;
      data[k + 5] = 0;
      data[k + 6] = fade ? fade[i] : 1;
      data[k + 7] = 0;
    }
    b.appendVerticesInterleaved(data);
    b.appendIndices(idx);
    if (!b.isValid()) {
      print("Clearance: mesh not valid: " + this.object.name);
      return;
    }
    this.visual.mesh = b.getMesh();
    b.updateMesh();
    this.builder = b;
  }

  /** Adds more triangles to the mesh, for a draw-in. */
  append(idx: number[]): void {
    if (!this.builder || idx.length === 0) return;
    this.builder.appendIndices(idx);
    this.builder.updateMesh();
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
