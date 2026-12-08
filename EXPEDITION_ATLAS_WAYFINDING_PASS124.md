# Pass 124 — Actionable Expedition Atlas

The Crossing Atlas now offers one contextual, mobile-friendly action, derived from the current read-only route advice. If the current reach has incomplete formation research, it opens Formations; otherwise it directs the player to the existing flight study. When both are filed, players can claim the existing one-time expedition distinction. If the recommended accessible research location is elsewhere, the Atlas offers the existing travel command, without bypassing Pioneer prerequisites. If no previously charted route is suitable, it offers an uncharted crossing without predicting the destination. Eight completed family distinctions produce an archival completion message without another claim.

All actions reuse existing handlers and reward protection. This PR adds no save keys, new currency, new lore, hidden auto-travel, tutorial changes, or new menu screen.

## Merge gate
Run `npm test`, `npm run build:mobile`, `npm run test:mobile`, and `npm run test:ios`. Verify static smoke and macOS iOS Simulator checks in GitHub, and check the compact Atlas on iPhone portrait, including locked Pioneer and non-returnable routes.
