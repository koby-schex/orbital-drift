# PR #105 — Living Reach Expedition Dossiers

Each of eight known reach families now has a named observation assignment, tied to the existing first-survey Codex. The seeded assignment selects one of three *different* gameplay tasks: survey two unique formations, compare two environments, or locate a rare formation (with a four-survey fallback). These are one-time, optional, objective-based studies rather than new lore. Rewards: five units of the family's research resource and two DataCores, or five DataCores in DataCore families. Claim keys persist in existing Vault discoveryKeys and survive saves. This adds a meaningful reach-specific gameplay objective without extra HUD clutter or new controls.

## Verification
Run npm test, npm run build:mobile, npm run test:mobile, npm run test:ios. iPhone playtest should visit at least three non-tutorial reaches, check dossier tasks on Explore and Journey, scan to completion, cross/reload and confirm no duplicate reward. Save version remains 20. This is an incremental encounter-depth pass, not a final rendering or environmental-physics overhaul.
