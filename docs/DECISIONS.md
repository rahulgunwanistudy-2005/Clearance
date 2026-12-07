# Decisions and conflicts

Newest at the bottom. Each line says what was decided and why.

## 2026-12-03, Phase 0

- **D1. Lens Studio version.** Not installed on the build machine yet, so nothing has been confirmed. Planned: 5.25. The kit prefers 5.24 unless LEAF will not install on it. LEAF's own page says it needs 5.25 or later and Interaction Kit 4.0.0 or later (https://docs.lensstudio.com/build-with-ai/clad/tools/test-your-lens-with-leaf).
- **D2. Package names.** `InteractionKit.lspkg` and `UIKit.lspkg` (the 5.25 names).
- **D3. Units.** Centimetres everywhere in code.
- **D4. Core is Lens-free.** `Assets/Scripts/Core/` imports only from itself. A test enforces this.
- **D5. No approved brief.** `devpost/design-brief.md` does not exist, because plan-lens has not been run. The build follows the build prompt, ENGINE_SPEC.md and the owner's planning notes (kept outside the repo). No brief was made up. When the real one exists, check it against this log.

## 2026-12-03, Phase 1

- **D6. Band widths use an exact formula, not bisection.** The wire lies in the span plane, so each width has a closed form. It is faster. It is also a separate route from the classifier, so the parity test compares two independent calculations. A property test checks the formula against bisection.
- **D7. Extra stations.** Where a band closes to nothing, a few extra stations are packed against that point. Without them, straight pieces would cut the corner.
- **D8. Move hint.** The per-frame hint uses the same closed form, so it allocates nothing. `moveHint` keeps the spec's bisection, and a test holds the two to 1 cm.
- **D9. Tightest curl.** A fit may not use `a` below a quarter of the span. The spec sets no lower limit, and one wild Monte Carlo run could otherwise make sigma infinite. If over 10% of runs break, sigma is treated as unknown and no sleeve is drawn.
- **D10. Strict coverage.** The spec's coverage test uses RULE + 2 sigma, which counts the 10 ft itself as room for error, so it is almost always 100%. The eval reports it, and also a strict version: the true wire within 2 sigma of the fit, with and without the 30 cm sag allowance. Quote the strict one.
- **D11. Eval extras.** The eval adds ordinary sag (a = 18000) and bases pinched from 4 m to the case in the spec.
- **D12. CONFLICT: a = 1800 for the stand-in wire.** With a = 1800 and S = 3500 the wire is about 1,609 cm high at the poles, a 9 m sag. Two results follow. No band reaches the poles. "Green at 10 m" (done criterion 2) is impossible with 0.75 degree aim: it needs sigma under about 40 cm, and the best arrangement tried gave 55 cm. The brief's criterion wins on product behaviour, so the stand-in defaults to a = 18000 (85 cm sag). a = 1800 stays in the fit tests, the C1 test and the eval.
- **D13. Test tolerance.** One test first asked a clamped straight fit to land within 0.05 cm. The spec's clamp (a = 1e6) itself bends by up to 0.5 cm over that gap, so the limit is 0.5 cm. No spec threshold changed.
- **D14. CONFLICT: OSHA townhouse ladder.** The spec uses L = 975.4 cm (32 ft). EVIDENCE F4 says a reach of 31 ft (944.9 cm). Both are tested. Both come out AMBER. Use 31 ft in public text.
- **D15. CONFLICT: foot offsets.** The spec's offsets mix L/4 and L cos 75.5 degrees. The difference is under 1 cm and changes no band.
- **D16. "Clear by" number.** It is the smaller of the two margins past the sleeve, rounded down. The sleeve already holds 2 sigma and the sag allowance, so the claim is cautious. The +/- is 2 sigma.
- **D17. Move hint and the film.** The hint goes to the next band out, so red leads to amber. The film script's "step back 2.1 m, turns green" needs two moves, or a rewrite.
- **D18. Two-button limit.** The brief allows two buttons but lists four actions. The card shows Ladder and More. More swaps in Carry and What if it tips. A flagged fit shows Undo and Ladder. While carrying there is no card, and a pinch puts the ladder down.
- **D19. Past the poles.** The card never says "clear" there. It says "Not measured past the poles."
- **D20. Rejection words.** The spec gives exact words for two messages. The others are written in `Core/measure.ts` and tested word for word.
- **D21. Added Core files.** `constants.ts`, `wire.ts` and `card.ts` are not in the spec's list. They hold shared settings, the wire polyline and the card text.
- **D22. Tip time.** The slowest amber contact found was 3.03 s (10 m ladder, outer edge). The "sparks within 3 s" criterion holds for the 8 m case but not at that extreme. The physics was left as it is.

## 2026-12-03, Phases 3 to 7 without Lens Studio

- **D23. Hum pitch.** Lens Studio's AudioComponent has no pitch setting (checked in its public docs). The hum is two loops, at pitch 1.0 and 1.5, blended by the engine's pitch value.
- **D24. What the LEAF tests read from the stand-in.** They read the wire's position to turn the head toward it, as a person's eyes would, and to grade. The engine still receives only head rays.
- **D25. CARD scenario.** Added to the planned seven. It presses the ladder button and checks that the press does not count as a measuring pinch.
- **D26. Dry run.** The Lens code and the scenarios run in Node against a small fake of Lens Studio (`tools/fake-lens/`). It finds coding mistakes. It is not LEAF and is never reported as LEAF.
- **D27. Type stubs.** `tools/lens-types/` is a hand-written list of the Lens members used, taken from public docs and samples. Replace it with the real typings once Lens Studio is installed.
- **D28. Memory per frame.** A profile found about 4,900 bytes allocated per engine step, from passing 12 numbers to a function 63 times. The maths moved inside the loop. No result changed.
- **D29. First band rebuild.** The very first rebuild in a fresh Node process takes 3.5 to 6 ms, over the 2 ms budget. Every later one is well under. The budget was not changed. The first rebuild happens once, with the fit, when the sleeve appears.
- **D30. Ladder button words.** The button says what a press will do ("Use 10 m ladder"). The card line already says the ladder in use.
- **D31. Ladder prop.** The stand-in ladder is drawn but cannot be grabbed. Carry starts from the button, which the build prompt allows.
- **D32. Sparks.** Built from code as a simple mesh, not VFX Graph. This is second in the cut order. Contact time and place come from the engine.
- **D33. One codebase.** Lens Studio 5.25.1 made a SPECS project from the Base Template. Its scene, render assets, packages and project file were copied into this repo as `Clearance.esproj`, and Lens Studio now opens this folder directly. Generated folders (Cache, Support, Workspaces), the MCP token file and the device debug key stay out of git through Lens Studio's own ignore block.
- **D34. No Git LFS.** Lens Studio writes a `.gitattributes` that routes `Assets/` and `Packages/` through Git LFS. git-lfs is not installed here and the audio was already committed as plain files, so mixing the two would leave clones in a confusing state. The file is ignored. The whole project is about 6 MB, well under GitHub's limits.
- **D35. LEAF from the Asset Library.** Leaf (Snap Inc., 425 kB) was imported from the Asset Library, which also pulled in Bitmoji 3D. The LEAF plugin was loaded with "Trust and Load" after the owner said yes. All Clearance scripts, the 8 scenarios included, then compile against the real LEAF, Interaction Kit and UI Kit sources with zero errors (checked with tsc on Lens Studio's own generated config).

## 2026-12-07, first runs in Lens Studio 5.25.1 and LEAF

- **D36. BLIND read the wrong ruler.** In the first LEAF round BLIND failed: "Expected > 0, received 0" on the sleeve moving after a re-measure. The engine was right: the fitted low point went from 690.0 to 790.0 cm, the 100 cm raise. The probe was wrong. `Walk.sleeveBottom` read `RenderMesh.aabbMin.y`, which was 0.0 before and after. `aabbMax.y` was right (1127.9 cm after the raise), but `aabbMax.z` read 0.0 while every sleeve vertex sits between about z = -1015 and -188. So in 5.25.1 the bounds of a MeshBuilder mesh always take in the mesh origin. `sleeveBottom` now reads the lowest vertex with `getVertexDataForAttribute("position")`: 124.7 cm before, 215.3 cm after. No threshold changed. The Node fake now starts its bounds at the origin too, so the old probe would fail there as well. C3 still measures the amber band width from its bounds. It passes and the widths change with the ladder, but if the band ever lay on one side of local x = 0 only, the width would include the origin. Not changed yet.
- **D37. Card text size.** At `textSize` 60 the card capitals measured about 0.6 cm at the card's 80 cm (front orthographic render, 16 px at about 26 px/cm, scale taken from the 1.2 cm reticle disc). DESIGN.md asks for at least 2.2 cm. At 220 they measure about 2.3 cm (30 px at about 12.8 px/cm). At that size two button labels side by side are about 70 cm wide, wider than the view, so: the card line wraps in a 44 cm box, the two buttons are stacked (40 by 6.5 cm), the line grows upward from just above the buttons, and the card sits 10 cm below eye height instead of 15 so the 5-line amber card stays inside the Specs display area in the preview. Feel unproven: not seen on glasses. Known gaps: the amber edge arrow now overlaps the first line, and the world signs ("Work here", "Not measured past the poles") still use the default text size.
- **D38. Line material without a custom node.** The Unlit preset has no node for "Base Color times texture0.x". `Line` uses the Unlit preset with Base Texture on: a 256 by 4 black to white ramp (`Assets/Textures/FadeRamp.png`) sampled on mesh UV 0 with clamp to edge. The meshes write the fade into u and 0 into v, so the sample is the fade. Blend Add, two-sided, depth write off. Whether the ramp is read as sRGB was not checked, so the fade may not be linear. `StandIn` is the Unlit preset, opaque, two-sided.
- **D39. Scene as built.** `Clearance`, `StandIn`, `Yard` and `LeafTests` sit at the origin with no parent. `floorY` -160, `poleZ` -600, `halfSpan` 1750 on the stand-ins; the controller only has `floorY`, also -160. An Audio Listener was added to the camera: without it the preview warned 165 times in one start. The Lens Studio MCP tools added an "AiPreviewAgent Handler" object and `Packages/AiPreviewAgentInspect.lspkg` (656 kB) for their runtime queries. Both are committed, because the scene refers to the package and LEAF ran with it. Take both out before publishing the Lens. Lens Studio added `leaf_plugin_settings.json` to `.gitignore`; that line is kept.
