# Scene setup

What was done in Lens Studio 5.25.1 on 2026-12-07, through the Lens Studio MCP tools. The scene is saved in `Assets/Scene.scene`; nothing below needs doing again on a fresh clone.

1. The project started from **SPECS > Base Template** and lives in this folder (D33).
2. Interaction Kit 4.0.0, UI Kit and LEAF are installed. The import roots in `Assets/Scripts/` match: `InteractionKit.lspkg`, `UIKit.lspkg`, `Leaf.lspkg`.
3. Two materials in `Assets/Materials/`, both from the Unlit preset and both two-sided.
   - `Line`: Blend Add, depth write off. Base Texture is `Assets/Textures/FadeRamp.png`, a black to white ramp sampled on mesh UV 0 with clamp to edge. The meshes write the fade into u, so the result is Base Color times texture0.x (D38).
   - `StandIn`: opaque (blend off).
4. Objects at the origin, with no parent:

| Object | Component | Inputs |
|---|---|---|
| `Clearance` | `ClearanceController` | `Camera Object`, `Line`, the five files in `Assets/Audio/`, `floorY` -160, `textSize` 220, `font` Atkinson Hyperlegible Next (`Assets/Fonts/`, D45) |
| `StandIn` | `StandInWire` | `StandIn`, `floorY` -160, `poleZ` -600, `halfSpan` 1750 |
| `Yard` | `StandInYard` | `StandIn`, `floorY` -160, `poleZ` -600, `halfSpan` 1750 |
| `LeafTests` | `LeafIndex` | none |

5. `Camera Object` also has an Audio Listener, so the hum is spatial (D39).
6. The Lens Studio MCP tools added `AiPreviewAgent Handler` and `Packages/AiPreviewAgentInspect.lspkg`. Remove both before publishing (D39). Simulating hands added `Packages/AiPreviewAgentInteract.lspkg`, which is kept out of git; remove it too (D43).

The names `Clearance` and `StandIn` are used by the tests.

Preview: SPECS 27, Interactive, Sunlit Room. The Lens starts with no errors and registers all 8 LEAF scenarios.

## The five "check first" items, as found

| Assumption | Result | How |
|---|---|---|
| `quat.lookAt` turns +Z toward the given direction | Holds | The card, turned with `lookAt` toward the wearer, comes out with identity rotation when the wearer is straight ahead on +Z. C1 aims the head with `lookAt` and its pinch rays land on the true wire points (0.00 cm error) |
| A text or button faces +Z | Holds | The card text reads the right way round in the preview, and the buttons show their labels |
| `RenderMesh.aabbMin` and `aabbMax` update after `updateMesh()` | Partly wrong | They update, but they always take in the mesh origin: `aabbMin.y` read 0.0 for a sleeve whose lowest vertex was 124.7 cm. The BLIND probe now reads vertices (D36) |
| Text size 60 | Wrong | Capitals about 0.6 cm at 80 cm against the 2.2 cm asked for. Now 220, about 2.3 cm, with wrapping and stacked buttons (D37) |
| `RenderMeshVisual` from code needs its material before its mesh | Not tested the other way | `CodeMesh` sets the material first, and every code-built mesh draws |

## Seen in the preview, not yet acted on

- On a diagonal the amber edge arrow can sit on the end of a pole sign. The arrow avoids the card, not the signs (D50).
- On the green card the +/- (2 sigma) can be larger than the "Clear by" number. The number is already past a sleeve that holds 2 sigma (D16, D46). Check what a reader makes of it before filming.

Fixed since the first runs: world signs behind the card (D44), presses missed on a drifting card (D48), stray-pinch messages that stayed (D47), the default font (D45), no feet on the card (D46).
- The Preview panel in this workspace is docked as a tall narrow strip (1392 by 3751), so the screenshots in `docs/img/` are narrow.
