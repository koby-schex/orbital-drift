# Pass 114 — flight studies in the Between

Each of the eight reach families gains one **optional, in-flight exploration study** with a distinct completion condition. Progress builds only in open space at meaningful speed, away from planets and precision orbital approaches. No additional flight button or screen overlay.

Studies: outward thermal departure; cross-current tracing; directional prism carving; gentle living passage; measured archive circuit; inward void descent; parallel countersteer; and unpowered luminous observation.

A completed study grants at most five local resources plus two DataCores, or six DataCores for research-focused reaches. Each reach can pay only once. The study and claimed state persist in the existing worldEvents payload with backward-compatible hydration; no save-version bump. Progress is saved at 25-percent milestones and completion, without per-frame storage writes.

## QA
Run `npm test` and mobile/iOS workflows. On a physical iPhone, open Explore to read the study, fly the instructed maneuver in clear space, reopen Explore to inspect progress, complete and check reward once, save/reload, verify claimed status and no repeat rewards. Repeat for a different reach type and confirm tutorial/orbital approach remain unaffected. Observe for nuisance notifications and performance degradation.
