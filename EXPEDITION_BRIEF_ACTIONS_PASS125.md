# Pass 125 — Contextual Expedition Brief Actions

The Home/Explore Expedition Brief now offers one accurately labeled action instead of a generic “View next activity” link. Active signals and living-reach contacts retain priority; when the local dossier and flight study are complete, the brief offers the existing guarded one-time expedition filing action. Other steps link to formation research or flight-study controls. Completed local activities lead back to the Crossing Atlas, where the player can evaluate reachable charted routes or choose a new crossing.

No new screens, HUD controls, save keys, reward changes, auto-travel, or lore. Legacy pass 120 isolated-VM fixtures are updated to match the new nested helper. Tests cover every action category, signal precedence, claim behavior and script parse.

Merge only after `npm test`, `npm run build:mobile`, `npm run test:mobile`, `npm run test:ios`, and GitHub static/iOS workflows succeed. Manually inspect iPhone portrait widths and ensure signal actions do not initiate travel.
