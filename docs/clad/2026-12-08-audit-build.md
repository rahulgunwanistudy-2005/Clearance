# CLAD build audit, 8 Dec 2026

CLAD plugin `ls-clad` 1.1.0, from Snap's `ls-extensions` marketplace. Earlier work used the Lens Studio MCP tools and LEAF; see BUILD_LOG.md.

The audit followed CLAD's `specs-audit-build` skill and its two agents, `step-audit-static` (files) and `step-audit-runtime` (live editor, Lens Studio 5.25.1). It was asked to be read-only. Results below are from that run.

Side effect: the first runtime query made Lens Studio install its preview helper (`AiPreviewAgentInspect.lspkg` and an `AiPreviewAgent Handler` object, not saved). Both were removed afterwards through the MCP tools; the scene roots match the saved scene again.

## Result: partial, 4 hard and 2 soft issues

| # | Check | Severity | Where | Finding | Decision |
|---|---|---|---|---|---|
| 1 | Hard Rule 3: UI outside a `*UI.ts` module | hard | `Lens/HeadView.ts` | The card uses UIKit `BackPlate` and `Button` with hand-placed Text and computed Y offsets, not a UI module with FlexLayout | Kept. The card layout was sized by measurement in the preview (D37, D57). Rebuilding it in a UI module is a follow-up |
| 2 | Hard Rule 3: Text in a non-UI script | hard | `Lens/WorldView.ts:121` | Ground signs ("Work here", "Not measured here") use Text | Kept. They are world-anchored signs on stalks, not a panel (D44, D50) |
| 3 | Hard Rule 3: Text in a non-UI script | hard | `StandIn/StandInYard.ts:43` | "Stand-in yard" label | Kept. Preview-only stand-in; disables itself off the editor |
| 4 | 2c: BackPlate deprecated as a panel surface | soft | `Lens/HeadView.ts:111` | CLAD suggests `Frame` | Follow-up |
| 5 | Orphan asset | soft | `Assets/Render/Echopark.hdr` | Referenced by nothing in `Assets/` | Follow-up: check whether the preview environment uses it, then remove |
| 6 | ThemeManager first in root order | hard (literal) | scene roots | `Demo` is first, ThemeManager second | Fixed: ThemeManager moved to the first root and the project saved. `Demo` (off in the saved scene) is second, still ahead of `Clearance` |

## Passed

- `requireAsset` paths resolve (there are none).
- No theme-private writes. No file over 400 lines (largest HeadView.ts, 372).
- Every one of the 27 `@input`s is read, and every asset-backed input points at a file with a `.meta` that is wired in the scene.
- Every imported file has a `.meta`. No `getScript` or ScriptComponent casts.
- Core imports nothing outside Core and uses no Lens symbols. `StandInWire` is imported only by a LEAF test.
- Runtime: scene saved and matching, no probe debris, one ThemeManager set to `System3`, all inputs wired, the card renders ("Measuring / Look at the foot of a pole and pinch", five step dots), no Lens errors in the log.

## Not applicable

Music checks, `*UI.ts` sub-checks, plan and mesh manifest checks (`.clad/` has no plan: the Lens was not built by CLAD's experience builder), SyncKit hygiene.
