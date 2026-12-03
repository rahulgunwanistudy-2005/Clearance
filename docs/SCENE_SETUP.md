# Scene setup

The steps left once Lens Studio is open. They go through the Lens Studio MCP tools or by hand in the editor. They are written from the code and have not been tried.

1. Start from **SPECS > Base Template** and save the project into this folder.
2. Add Interaction Kit, UI Kit and LEAF from the Asset Library. Check the import roots in `Assets/Scripts/` match the installed names.
3. Make two materials. Both unlit and two-sided.
   - `Line`: additive blend, depth write off. Multiply Base Color by `texture0.x`, which the meshes use to fade past the poles.
   - `StandIn`: opaque, with a Base Color.
4. Add three objects at the origin, with no parent transform:

| Object | Component | Inputs |
|---|---|---|
| `Clearance` | `ClearanceController` | Camera object, `Line`, the five files in `Assets/Audio/` |
| `StandIn` | `StandInWire` | `StandIn` material |
| `Yard` | `StandInYard` | `StandIn` material |

5. Keep `floorY`, `poleZ` and `halfSpan` the same on all of them.
6. For tests, add an object with `LeafIndex`.

The names `Clearance` and `StandIn` are used by the tests.

## Check first, because they were written without the editor

- `quat.lookAt` is assumed to turn +Z toward the given direction.
- A text or button is assumed to face +Z.
- `RenderMesh.aabbMin` and `aabbMax` are assumed to update after `updateMesh()`.
- Text size 60 is a guess.
- `RenderMeshVisual` set from code may need its material assigned before the mesh.
