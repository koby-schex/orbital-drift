# Pass 126 — Living Discovery Impressions & Cross-Reach Research

## Player experience
Twenty-four distinct observational vignettes (three for each of the eight reach families) are discoverable only after an existing formation dossier or local flight study has been filed. A compact expandable **Field impressions** entry appears within the current research archive, rather than on the flight HUD. Players choose **Study**, **Preserve** or **Compare**; choices provide modest differentiated existing-resource rewards (DataCores, Crystal or Alloy) and remain in the archive across saves.

## Continuity and progression
- One-time family+impression claim markers prevent reward farming, while different reaches can surface an as-yet-unrecorded impression.
- The next impression considers the reach seed, previous recorded methods, verified field intelligence and encounter echoes. Prior cross-reach reports provide comparison context and a bounded comparison reward bonus.
- The same method used across two *distinct* reach families earns a one-time DataCore insight bonus per method (maximum three). No new currency or permanent lore claim.
- Records are strictly sanitized on load. Existing save version **20**, existing travel, Pioneer, tutorial and reward systems are preserved.
- All 24 texts are framed as uncertain field observations, not new Ninefold canon. These are **textual observational discoveries**, not additional procedural 3D geometry.

## Validation
Run `npm test`, `npm run build:mobile`, `npm run test:mobile`, `npm run test:ios`, and GitHub's static and iOS Simulator workflows. Test fresh/legacy save load, revisit anti-farming, changing reach families, small-screen archive controls, offline reload and low-motion mode on an actual iPhone before release. PR remains draft until CI green.
