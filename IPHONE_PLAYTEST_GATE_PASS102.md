# Ninefold: Between the Nine — iPhone 14 playtest gate (PR #102)

This document is an **acceptance checklist**, not evidence that a physical iPhone was tested. Automated CI validates logic and a simulator build; visual quality, controls and App Store readiness still require device testing.

## Before testing
1. Use the most recent iOS build from `main` after both GitHub workflows are green.
2. Record app build, iOS version, device, graphics quality, motion setting, and whether the journey was created or restored.
3. Back up the current journey using the in-game export before destructive or save-recovery testing. Do not delete production save data to simulate a failure.

## Flight and visual acceptance
- [ ] On iPhone 14, inspect title, launch, low-light flight, travel to a very different reach, formation surface, ship, trail and ambient depth at High and Low quality.
- [ ] Release / Brake / Thrust labels remain single-line and readable across default and enlarged touch control layouts.
- [ ] Joystick does not cover fuel and boost readouts; move and reset custom controls and repeat after changing orientation / display size.
- [ ] Steering, braking, thrust, lock-on and orbital slingshot remain responsive with no lost press or stuck input; repeated rapid taps do not lock to an unintended target.
- [ ] During Pioneer rescue, input stays suspended, the rescue completes only once and the ship does not lurch on the completion frame.
- [ ] Reduced Motion prevents nonessential background movement; Low/Battery Saver keeps the visuals legible.
- [ ] Run a sustained flight through visually dense reaches and look for frame pacing problems, thermal throttling, asset popping or black-screen regressions.

## Progression and recovery acceptance
- [ ] Fleet missions can launch, return from background and be claimed once; supported cultural rewards do not double on relaunch.
- [ ] Research milestone awards do not repeat after scanning previously surveyed formations or reloading.
- [ ] Mission progress bars remain bounded from 0 to 100 and command overview never displays NaN/Infinity.
- [ ] Capture, production, resource claiming, upgrades and research milestones work as before.
- [ ] Background on flight and during rescue, reopen, resume deliberately, and confirm correct location, fuel, mission state and controls.
- [ ] Export a valid save, test a restored copy, and confirm original ownership/customization and progression remain intact.

## Mobile command and UI acceptance
- [ ] Check Fleet, Civilization, Resources, Journal and Settings for truncated text, excessive tap depth, nonfunctional back navigation and unreachable buttons.
- [ ] Verify joystick, mini-map, status and fuel panel safe areas with default, enlarged and edited layouts.
- [ ] No unexpected overlays, lingering notification badges or repeated autosave interruptions.
- [ ] Review accessibility: touch targets, font legibility, VoiceOver names, Reduced Motion and contrast.

## Release decision
- Both **Validate Orbital Drift** and **Verify iOS Simulator Build**: green on the candidate commit.
- All severe or blocking device findings: resolved or explicitly recorded as release blockers.
- Visually approved by the user on physical iPhone 14; passing automated tests alone does not prove art quality.
- No unsupported claims of TestFlight distribution, real-device performance or App Store approval.

Record each issue with: reach name, screenshot/video, controls setting, steps to reproduce, expected/actual behavior and save state (fresh/restored).
