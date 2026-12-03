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
