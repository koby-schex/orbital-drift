# PR #108 — Mobile command cohesion

## Changed
- Full-screen safe-area-aware mobile command sheet with stable 44px touch targets, improved narrow-width wrapping, and better scrolling/keyboard accessibility.
- Pioneer operations status strip makes ready reports, active missions and research visible without additional navigation.
- Fleet mission cards keep their launch/claim actions visible while placing lengthy descriptions, tags and boosts in native accessible disclosures. The original mechanics and pre-launch reward previews remain intact.
- The Help manual now uses one compact expandable topic per subject rather than a wall of text.
- Menu rerenders preserve disclosure state by stable key and retain focused action buttons. Navigating between screens resets scroll to the top instead of stranding players midway down a new page.
- No save schema change; no gameplay or reward balancing changes. iPhone 14 and smaller device UI test recommended.

## Verification
Run npm test, npm run build:mobile, npm run test:mobile, npm run test:ios and GitHub iOS Simulator workflow. Device-check portrait menu safe areas; Fleet launch, progress and claim; Pioneer status; Help keyboard navigation; Home/Back/Close; text overflow; pause/reopen and saved-game recovery.
