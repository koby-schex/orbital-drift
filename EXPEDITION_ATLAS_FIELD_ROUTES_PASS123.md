# Pass 123 — Expedition Atlas field routes

The Crossing Atlas now displays existing reach research status beside charted destinations and provides an optional compact route guide. A route recommendation is derived only from visited, returnable systems and ranks the current playable reach first; closed folded passages and tutorial destinations are excluded. Unknown crossings are never described as guaranteeing an uncompleted family. No changes to ship travel, rewards, procedural generation, save version, lore, currencies, or phone HUD.

## Validation
Run `npm test`, `npm run build:mobile`, `npm run test:mobile` and `npm run test:ios`, then ensure static and iOS Simulator CI checks pass. On iPhone, inspect short and long reach labels, closed-route states, current-location advice, family completion updates, and preservation of travel blocking while the Pioneer is unavailable.
