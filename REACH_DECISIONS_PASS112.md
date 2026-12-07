# Pass 112 — reach decisions matter

- Reach-local living events are selected **after** family filtering so global recency cannot displace a region-specific event.
- Each of eight observed reach families provides distinct research or material response on event resolution.
- First choice receives a modest archival analysis return (3 DataCores); subsequent choices receive a reach-specific field material (1 DarkMatter or 4 common units).
- Preview includes crew and witness bonuses, and event choices show exact post-bonus reward before confirmation.
- Resolution writes its field response to the saved event record and event history. Reopening a resolved event does not grant rewards again.
- Missing legacy `reachFamily` records resolve using the current reach without a save migration.
- No tutorial, flight controls, on-screen HUD, prices, ads, or core physics changes.
- Automated regression: `tests/reach-decision-pass112.mjs`.

## iPhone QA
In two different reach families, open the Pioneer living event panel, compare each choice and its expected resources, resolve once, close/reopen, then save/reload. Confirm the same event is still resolved and awards cannot be claimed twice. Validate single-line/touch readability at 390 × 844 and in the smallest supported viewport.

**Merge only after** Node regression and iOS Simulator checks pass; hands-on device testing remains required.
