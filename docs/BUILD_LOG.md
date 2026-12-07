# Build log

This log records each CLAD agent or skill used: what was asked, what it made, and what changed after.

## CLAD, Lens Studio MCP and LEAF

Lens Studio and CLAD were not installed on the build machine on 2026-12-03. From 2026-12-07 the Lens Studio MCP tools and LEAF (CLAD's test framework) are in use; each use is in the table "Work done in Lens Studio" below. The CLAD plugin (`ls-clad`) and the Devpost skill pack (`plan-lens`) were added on 2026-12-08; their use is logged at the end of that table.

## Work done outside Lens Studio

| Date | Work | How it was checked |
|---|---|---|
| 2026-12-03 | Tooling: vitest, coverage, tsx, fast-check | `npm test` runs an empty suite |
| 2026-12-03 | Core engine, G1 | 120 tests pass, 99.76% line coverage on Core, eval written |
| 2026-12-03 | Lens code: controller, views, stand-in, sounds | Type-checked against hand-written stubs, and dry-run on a fake. Never run in Lens Studio |
| 2026-12-03 | 8 LEAF scenarios | Dry-run on a fake: all 8 pass there. Never run in LEAF |
| 2026-12-03 | Dry-run check | Broke the Lens five ways on purpose. The first try missed two, so two checks were made stronger. All five are now caught |
| 2026-12-03 | Speed and memory bench | `npm run bench`, results in PERF.md. Found and fixed memory use in `segPolyline` (D28) |
| 2026-12-03 | Design pass with the `frontend-design` skill | Asked for a token plan and a critique. Wrote DESIGN.md. After the critique the ladder button text changed (D30) |
| 2026-12-07 | Lens Studio 5.25.1 installed, project merged into this repo, LEAF imported | Lens Studio opened `Clearance.esproj` and imported all scripts and sounds. Before LEAF, only the LEAF test files failed to compile. After LEAF, tsc on Lens Studio's generated config: 0 errors in Clearance code. Scenarios not run yet |

## Work done in Lens Studio

Lens Studio 5.25.1, driven only through its MCP tools. LEAF results are copied from the Lens Studio log; the filtered lines are in [leaf/2026-12-07-preview-runs.txt](leaf/2026-12-07-preview-runs.txt).

| Date | Work | Tools | How it was checked |
|---|---|---|---|
| 2026-12-07 | LEAF plugin check | `leaf_status`, `open_leaf_panel` | Plugin installed and compatible, package in the project, panel opened |
| 2026-12-07 | Materials `Line` and `StandIn`, fade ramp texture (D38) | `asset-graphql`, `ExecuteEditorCode` | Pass settings read back: Add, two-sided, depth write off, ramp on Base Texture, clamp to edge |
| 2026-12-07 | Scene objects `Clearance`, `StandIn`, `Yard`, `LeafTests`, Audio Listener (D39) | `VirtualScene`, `scene-graphql` | Inputs read back; scene saved to `Assets/Scene.scene` |
| 2026-12-07 | Preview on SPECS 27, Interactive | `PreviewPanelTool`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool` | Compile succeeded. No errors at start; only a Lens Studio depth format warning. All 8 scenarios register |
| 2026-12-07 | LEAF round A, 8 scenarios | `run_leaf_scenario` | 7 passed, BLIND failed |
| 2026-12-07 | BLIND diagnosis and probe fix (D36) | `run_leaf_scenario` with temporary prints, removed after | Bounds of a code-built mesh take in the origin. Probe now reads vertices |
| 2026-12-07 | LEAF rounds B, 3 x 8 | `run_leaf_scenario` | 24 of 24 passed |
| 2026-12-07 | Card text size measured and raised, wrap, stacked buttons, card height (D37) | `QueryRuntimeSceneTool`, `CaptureRuntimeViewTool`, `CapturePanelScreenshotTool`, `MovePreviewCamera` | Capitals about 0.6 cm at size 60, about 2.3 cm at 220. Red and amber cards fit the Specs display area in the preview |
| 2026-12-07 | LEAF rounds C and D, 3 x 8 each | `run_leaf_scenario` | 24 of 24 passed each time. Round D is on the committed code |
| 2026-12-07 | Screenshots in `docs/img/` | `CapturePanelScreenshotTool`, `CaptureRuntimeViewTool` | Red, amber and green cards; sleeve and bands from above |
| 2026-12-07 | Node fake and type stubs updated for the new Text and RenderMesh calls | none | `npm test` 137 pass, `npm run typecheck` clean |
| 2026-12-07 | Edge arrow kept off the card, line spacing 0.7 (D40) | `RecompileTypeScriptTool`, `RunAndCollectLogsTool`, `MovePreviewCamera`, `QueryRuntimeSceneTool`, `CapturePanelScreenshotTool` | Arrow position read back (15.8 cm up at 60 cm in amber) and seen clear of the text in red, amber and a diagonal case |
| 2026-12-07 | World signs scaled by distance (D41), C3 reads vertices (D42) | `QueryRuntimeSceneTool` | Text size above 800 read back as 800, so the signs scale by transform. Scales read back: 4.32 and 12.5 |
| 2026-12-07 | Real hand pinches and UI Kit buttons (D43) | `PreviewInteractTool` | Pinch logged "pole base from floor plane"; Undo and ladder buttons worked and did not count as pinches; five pinches took the Lens from start to ready |
| 2026-12-07 | LEAF rounds E to M, 9 x 8 | `run_leaf_scenario` | 72 of 72 passed. Rounds K, L, M are on the final code |
| 2026-12-07 | Screenshots retaken | `CapturePanelScreenshotTool` | Red, amber, green, and the diagonal arrow case |
| 2026-12-07 | Fake and stubs: `Text.lineSpacing`, `quat.invert` | none | `npm test` 137 pass, `npm run typecheck` clean |
| 2026-12-07 | Font search and import (D45) | `FontSelector` (search, then import of Atkinson Hyperlegible Next after the user said yes) | 48 kB font in `Assets/Fonts/`, set on the controller's `font` input |
| 2026-12-07 | Signs above the card on stalks (D44), hidden within 1.5 m, pole sign one line (D50) | `RecompileTypeScriptTool`, `MovePreviewCamera`, `QueryRuntimeSceneTool`, `CapturePanelScreenshotTool` | Pole sign whole and above the amber card; the "Work here" stalk no longer crosses the green card |
| 2026-12-07 | Feet on the card, no-break spaces (D46), message timeout (D47), card hold (D48) | `PreviewInteractTool`, `QueryRuntimeSceneTool` | Card text read back in feet; "(7 ft)" kept on one line; a press right after a 32 degree head turn landed |
| 2026-12-07 | LEAF rounds N, O, P, 3 x 8 | `run_leaf_scenario` | 24 of 24 passed, on the final code |
| 2026-12-07 | Screenshots retaken, pole-sign view added | `CapturePanelScreenshotTool`, `MovePreviewCamera` | Red, amber, green at 8 m, and the pole sign above the amber card |
| 2026-12-07 | Fake and stubs: `Font`, `Text.font` | none | `npm test` 141 pass, `npm run typecheck` clean |
| 2026-12-07 | PERF scenario and core speed-ups (D54, D55) | `RecompileTypeScriptTool`, `run_leaf_scenario` | Band rebuild 36.6 ms down to 1.70 to 1.78 ms in Lens Studio; fifth sighting 78.7 down to 43 to 45 ms. Same output as before in 105 cases (Node compare script) |
| 2026-12-07 | Edge arrow wins over world signs (D52), fade ramp of two texels (D51) | `RecompileTypeScriptTool`, `asset-graphql`, `PreviewInteractTool`, `MovePreviewCamera`, `QueryRuntimeSceneTool`, `CapturePanelScreenshotTool` | FadeRamp reimported as 2 x 2. At the diagonal pose the near pole sign read back disabled and the arrow showed alone, 8 m and 10 m |
| 2026-12-07 | Screenshots retaken | `CapturePanelScreenshotTool`, `MovePreviewCamera` | Red, amber, green ("already counted", D53) and the pole-sign diagonal |
| 2026-12-07 | LEAF rounds Q, R, S, 3 x 9 | `run_leaf_scenario` | 27 of 27 passed, on the final code |
| 2026-12-07 | Preview helpers removed (D39, D43) | `scene-graphql`, `ExecuteEditorCode` | Scene object deleted, both AiPreviewAgent packages removed, project saved |
| 2026-12-07 | LEAF run T, after removing the helpers | `run_leaf_scenario` | C1 to CARD passed (8 of 8). PERF did not finish: the Mac went into clamshell sleep 23 s before it started, and two reruns with the lid closed stalled the same way. Not counted as a pass |
| 2026-12-07 | PERF rerun with the lid open | `run_leaf_scenario` | Passed: rebuild 1.746 ms, fifth sighting 38.85 ms. One frame after a ladder change took 73 ms |
| 2026-12-07 | Stubs: `MeshBuilder` erase and count methods | none | `npm test` 142 pass, `npm run typecheck` clean |
| 2026-12-07 | D56: band storage kept between rebuilds, `CodeMesh.setCounted` | `RecompileTypeScriptTool` | Compiled. `npm test` 143 pass (one run while Lens Studio recompiled had 1 failure; three reruns passed, the failure was not captured), `npm run typecheck` clean |
| 2026-12-07 | LEAF runs U: PERF six times on the D56 code | `run_leaf_scenario` | 4 passed, 2 failed (fifth sighting 50.9 ms, rebuild 3.18 ms) while the Mac was on battery in Low Power Mode, load average 28. Frame after a press, worst 6 to 21 ms in U1 to U3 |
| 2026-12-07 | LEAF run V: C1 to CARD on the D56 code | `run_leaf_scenario` | 8 of 8 passed, same values as runs Q to T |
| 2026-12-07 | `npm run bench` on the D56 code | none | PERF.md Node table rewritten: band rebuild median 0.068 ms, first ever 1.557 ms, fifth sighting median 2.685 ms |
| 2026-12-07 | LEAF run W: PERF three times, Low Power Mode off, still on battery | `run_leaf_scenario` | 3 of 3 passed: rebuild 1.91 to 1.99 ms, fifth sighting 41.0 to 49.2 ms; one frame after a press 102 ms (84 in head views) |
| 2026-12-07 | Design brief `devpost/design-brief.md` | none | Product contract written: persona, sourced problem, five done criteria, film beats, visual language |
| 2026-12-07 | Card redesign (D57), world marks (D58) | `RecompileTypeScriptTool` | Compiled |
| 2026-12-07 | Film rig (D59): street mode, `DemoDirector`, recording preview | `ExecuteEditorCode`, `scene-graphql`, `RecompileTypeScriptTool` | Takes 1 to 7 failed or looked wrong (missed pinches, poles inside buildings, sleeve curtain). Take 8: all 12 actions fired in order, 99.2 s uncut |
| 2026-12-07 | Test fakes: `BackPlate`, `vec2`, `HorizontalAlignment`, vec3 `distance`/`normalize` | none | `npm test` 143 pass, `npm run typecheck` clean |
| 2026-12-07 | Scene back to yard defaults, saved. LEAF run X | `ExecuteEditorCode`, `run_leaf_scenario` | 9 of 9 passed. C1 error 0.00 cm (sigma 34.2), FACE red (upright margin -321.4 cm), PERF rebuild 1.784 ms, fifth sighting 31.48 ms |
| 2026-12-07 | Film cut from take 8 with ffmpeg and PIL | none | Title, problem (E1, E2, E4, E7, E13), captioned take, proof card, end |
| 2026-12-08 | Devpost page: engine figures (`tools/eval/figures.ts`), 15 gallery slides (`devpost/make_gallery.py`) from take 8 frames, page text (`devpost/devpost-page.md`). A winning Devpost page was read with a web scrape tool for structure only | none | Figures run the Core engine on the film's five pinches. Every image link checked to exist; numbers checked against EVIDENCE, README and `docs/figures/accuracy.json`; `npm test` 143 pass |
| 2026-12-08 | Installed the Devpost Learn skill pack (`plan-lens`) and the CLAD plugin `ls-clad` 1.1.0 from Snap's `ls-extensions` marketplace | `npx skills add`, `claude plugin install` | Skill files in `.agents/skills/plan-lens`; plugin listed as installed, project scope |
| 2026-12-08 | CLAD build audit: `specs-audit-build` skill with its `step-audit-static` and `step-audit-runtime` agents, run read-only by a subagent following the plugin's files | `scene-graphql`, `QueryRuntimeSceneTool`, `CaptureRuntimeViewTool` | Partial: 4 hard, 2 soft issues, none blocking; all else passed. [clad/2026-12-08-audit-build.md](clad/2026-12-08-audit-build.md) |
| 2026-12-08 | `plan-lens` interview (skill pack) on the finished design; `devpost/design-brief.md` replaced with its brief, approved by the owner. Done criterion 5 changed from "read the card first time" (glasses only) to "the card matches the ground ring" (checkable in the preview) | none | Brief written from the owner's answers and the earlier brief; old brief in git history |
| 2026-12-08 | Removed the preview helper the audit's first runtime query installed | `scene-graphql` (delete object), `ExecuteEditorCode` (remove package) | Scene roots read back as the saved ten; no AiPreviewAgent files on disk |
| 2026-12-08 | CLAD audit finding 6 fixed: ThemeManager first in the scene roots | `ExecuteEditorCode` (reparent, save) | Roots read back: ThemeManager, Demo, Camera Object, ... LeafTests; project saved |
| 2026-12-08 | CLAD's `ls-clad:live-lens-tester` agent wrote LEAF scenario CARDRING (done criterion 5: card colour matches the ring), registered it, added it to the dry-run test list | `RecompileTypeScriptTool`, `run_leaf_scenario` | `npm test` 144 pass, typecheck clean |
| 2026-12-08 | LEAF run Y, one scenario at a time | `run_leaf_scenario` | CARDRING and C1 to CARD passed; PERF failed twice (rebuild 5.55 and 4.64 ms, limit 2) on 10% battery, Low Power Mode on, load 45. No threshold changed. [leaf/2026-12-08-preview-runs.txt](leaf/2026-12-08-preview-runs.txt) |

`QueryLensStudioKnowledgeBase` was tried twice and refused because Lens Studio is not signed in to Snap. The five "Check first" items in SCENE_SETUP.md were checked in the preview instead.

