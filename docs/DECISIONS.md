# Decisions and conflicts

Newest at the bottom. Each line says what was decided and why.

## 2026-12-03, Phase 0

- **D1. Lens Studio version.** Not installed on the build machine yet, so nothing has been confirmed. Planned: 5.25. The kit prefers 5.24 unless LEAF will not install on it. LEAF's own page says it needs 5.25 or later and Interaction Kit 4.0.0 or later (https://docs.lensstudio.com/build-with-ai/clad/tools/test-your-lens-with-leaf).
- **D2. Package names.** `InteractionKit.lspkg` and `UIKit.lspkg` (the 5.25 names).
- **D3. Units.** Centimetres everywhere in code.
- **D4. Core is Lens-free.** `Assets/Scripts/Core/` imports only from itself. A test enforces this.
- **D5. No approved brief.** `devpost/design-brief.md` does not exist, because plan-lens has not been run. The build follows the build prompt, ENGINE_SPEC.md and the owner's planning notes (kept outside the repo). No brief was made up. When the real one exists, check it against this log.
