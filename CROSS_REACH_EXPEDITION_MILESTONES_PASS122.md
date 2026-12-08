# Pass 122 — Cross-reach expedition synthesis

Completing local expedition chains in **distinct** reach families now progresses four voluntary research milestones, at 2/4/6/8 families. File each milestone to receive **5/8/12/16 DataCores** once. A completed reach family is counted only once regardless of how many systems of that family the player revisits.

A compact expandable section within the existing Expedition Brief lists progress and claim actions. No new HUD, navigation screen, currency, procedural asset or lore declarations. Legacy saves hydrate empty milestone flags automatically; the save schema remains version 20. All rewards require a real user click and recheck gating immediately before payout.

## Quality gates
Run `npm test` (including new `tests/cross-reach-expedition-milestones-pass122.mjs`), `npm run build:mobile`, `npm run test:mobile`, `npm run test:ios`, and both GitHub Actions workflows. Verify the 2/4/6/8 milestones, duplicate-tap prevention, save/reload, 390px portrait text wrapping, tutorial exclusion, and research archive retention on a physical iPhone.
