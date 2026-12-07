# Pass 118 — exact encounter previews

Encounter choices display their computed rewards, material costs, faction standing effects, hull damage after Coalition protection, fuel recovery and decoded insight before the player commits. Preview and resolution share a calculation function, preventing base figures from contradicting actual reward scaling. The existing verified-field advantage introduced in PR #117 is included in the same reward calculation.

No change to the event outcomes, faction reputation rules, event frequency, combat, tutorial or save version. Existing button disabled conditions remain, with reasons. No additional menus or HUD clutter.

QA: Run npm test and iOS workflows. Physically test a choice requiring BioGel, one with reduced hull damage, one with decoded mystery advantage, and one carrying verified field evidence. Confirm preview matches actual payout and fits the mobile modal at 390x844; confirm disabled choices cannot be selected.
