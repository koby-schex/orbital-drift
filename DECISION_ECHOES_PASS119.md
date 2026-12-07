# Pass 119 — long-tail decision echoes

A resolved exploration encounter now leaves an optional decision precedent for a *different reach*, derived from whether the player chose the first, second or third response. It becomes relevant when the player later resolves an existing living-reach event.

The new choice UI previews the combined reward before selection. Matching the recorded approach grants +5 DataCores and +2 Crystal; choosing a different approach grants +2 DataCores instead. The event records how it compared the precedent, and the echo is consumed before awarding resources. A pending echo is not overwritten. This gives future encounters a small, deliberate continuity without assuming NPCs share knowledge or altering canon, existing faction outcomes, choice requirements or story branches.

Data is saved in existing worldEvents with legacy-safe hydration and a bounded 24-item comparison history. Explore and Atlas show a compact expandable summary; no flight HUD additions and no save-version bump.

## QA
Run npm test and mobile/iOS checks. On iPhone, resolve an encounter choosing each option index (separate journeys), cross to another reach, inspect living-reach choice previews, choose matching or different response, confirm the displayed bonus and mission receipt, save/reload, and check that the same echo cannot be claimed twice. Check readability of buttons at 390x844.
