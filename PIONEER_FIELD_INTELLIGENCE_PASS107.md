# PR #107 — Pioneer local field intelligence

Completing the existing field dossier in the **current reach** supports new exploration and anomaly escort missions there with a modest 5% resource multiplier. Support stacks additively with existing role matching, crew research and local cultural agreements, and is evaluated at launch only. The reward and source name are snapshotted in the existing mission record: there is no new claim-time bonus, new resource type, save schema migration or tutorial effect. Idle vessels are ordered by appropriate role and estimated duration in the mission selector; mission board and return report expose the research support without a new screen.

## QA
Run `npm test`, `npm run build:mobile`, `npm run test:mobile`, and `npm run test:ios`, plus the iOS simulator CI workflow. On iPhone, check: claimed dossier -> new exploration/anomaly mission +5%; resource/capture missions unaffected; existing missions unchanged; relaunch/reload/claim exactly once; no overlap or wrapped text in mission selector. Save version remains 20.

This is a focused first Pioneer integration pass, not a complete fleet simulation redesign.
