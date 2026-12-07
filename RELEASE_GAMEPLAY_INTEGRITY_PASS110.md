# PR #110 — Gameplay Balance & Release-Candidate Integrity

This pass concentrates on economy, daily task progression and offline fleet-recovery correctness, with no new save version or flight mechanics.

## Improvements
- Daily task progress ignores invalid or negative increments and clamps restored counters to legal goals. Every discrete advance is persisted, including partial objectives; completed/claimed tasks do not gain extra progress.
- Daily rewards are verified against the game's known resource keys, finite safe positive integers, and a generous per-event safety bound before application. One-time claims remain one-time; normal daily reward sizes and task objectives are unchanged.
- Fleet mission hydration repairs malformed or impossibly distant future timestamps (maximum mission duration one hour); historical offline completions remain completed. Launch-time estimates also reject invalid mission base durations.
- Daily operation meter calculations cannot display NaN or negative values from damaged restores.

## QA before release
Run npm test, build:mobile, iOS Simulator CI. Physical iPhone 14 pass: new journey → tutorial → Pioneer → first crossing; daily tasks incremental progress + claim; begin/reload/complete two simultaneous fleet missions; repeated claims; force-close/reopen, background/foreground, backup import and recovery; Battery Saver and Reduced Motion. Gameplay economy and content still require player-experience balancing prior to shipping.
