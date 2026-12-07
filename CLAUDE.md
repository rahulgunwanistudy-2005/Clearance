@AGENTS.md

# Clearance project rules

- Product contract: `devpost/design-brief.md` (written by plan-lens; not created yet). Engineering contract: `docs/kit/ENGINE_SPEC.md`. Citable facts: `docs/kit/EVIDENCE.md` only.
- Lens Studio version: planned 5.25 (LEAF's docs require 5.25 or later; confirm at install). Interaction package import root: `InteractionKit.lspkg`. UI kit import root: `UIKit.lspkg`.
- Units: centimetres everywhere in code. Display metres first, feet in brackets: "3.0 m (10 ft)".
- `Assets/Scripts/Core/` is plain TypeScript, Lens-free, imports only from `Core/`. It is tested by `tools/` (vitest). No per-frame allocation on the hot path.
- `Assets/Scripts/StandIn/StandInWire.ts` is the only file that knows the true wire. Nothing imports it except LEAF tests, and those only to grade.
- Never write "safe" in UI text, README, film or Devpost copy. Use "clear of the 10 ft rule by X (+/-Y)". Red always says "Call your utility."
- Lens Studio only through MCP tools. Never edit `Cache/`. Never hand-edit `.esproj`.
- Tests: never hard-code results; never loosen a threshold without a dated line in `docs/DECISIONS.md`; report LEAF results only from actual run output.
- Log every CLAD agent or skill use in `docs/BUILD_LOG.md`.
- Writing (UI, docs, README, Devpost): plain words, no hype, no em dashes, numbers with sources, "logic proven" vs "feel unproven" labels.
- Commit at each gate: `G<n>: <what passed>`.
