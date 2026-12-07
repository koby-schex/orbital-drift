# Pass 113 — distinct flight currents across the Between

Eight reach families now impart very small, deterministic ambient movement differences in open space: outward drift, pressure eddies, directional shear, following currents, alternating stillwater, aperture undertow, phase opposition and soft oscillation.

## Safety boundaries
- Currents are off during the tutorial, orbit lock, slow-speed control, and close body approaches.
- No added fuel drain, player damage, new resources, save fields, or canon claims.
- Force magnitude stays at or below 0.003 velocity units per simulation tick with a per-frame step cap.
- The phenomenon is tied to the reach and simulation time, not render frame randomness. Existing flight controls, braking, gravity and rescue remain responsible for navigation.
- The existing field-method card describes the local flight condition. No on-flight text or new menu.

## Validation
Run `npm test`, `npm run test:mobile` and iOS Simulator CI.
On iPhone, fly through three very different reach families at cruising speed, then decelerate near a body, lock orbit, cross to another reach and verify controls, scan ranges and rescue behavior. Watch frame pacing and test reduced motion. Physical testing remains a release gate.
