# Pass 111 — offline navigation and safe updates

- Activate a new service worker only after all required shell assets install successfully.
- Navigation interception is limited to this app's registration scope; other same-origin apps and cross-origin destinations are unaffected.
- Offline game fallback is retained on HTTP failures and network loss; quota errors do not block online gameplay.
- Redirected, opaque and cross-origin responses are never used to overwrite the offline game shell.
- Cache namespace bumped to prevent stale shell reuse; previous app caches are removed on activation, unrelated app caches are retained.
- New regression coverage: `node tests/offline-update-pass111.mjs` through `npm test`.

**Device QA:** Install as PWA, launch offline, reconnect, reload after an update, verify a separate same-origin path is not intercepted, and confirm offline launch after a failed update. iOS TestFlight packaging and physical-device verification are still required. No save schema or gameplay changes.
