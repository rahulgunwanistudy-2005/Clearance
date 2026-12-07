# Build log

This log records each CLAD agent or skill used: what was asked, what it made, and what changed after.

## CLAD, Lens Studio MCP and LEAF

**No CLAD agent, Lens Studio MCP tool or LEAF run so far.** Lens Studio and CLAD were not installed on the build machine on 2026-12-03. Nothing in this repo may be described as built with CLAD or tested with LEAF until an entry appears here.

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
