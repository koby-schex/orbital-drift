# Pass 116 — independent field intelligence

After a combined field report is completed, the expedition retains an actionable follow-up based on that family's observations. Travel to **another reach family** and decode its unknown signal to independently verify the record and receive a modest one-time reward. Completing a different family report while a lead is active does not overwrite it.

Eight distinctive prompts reference existing observational data; they make no assertions about unresolved Ninefold canon. Signal verification pays 6 DataCores and up to 3 common field resources. The follow-up is cleared before the reward can be applied, preventing repeat claims on the same or restored state.

Progress lives in the existing v20 `worldEvents` payload, with conservative hydration for legacy saves, invalid data, and a capped 24-item comparison history. The Explore and Atlas views show a small expandable intelligence summary. No flight HUD additions or new currencies.

## QA
Run `npm test`, mobile packaging and iOS Simulator checks. On iPhone: finish a combined field report, open the follow-up, decode a signal in the same family (should not qualify), cross to a different family and decode (one award), save/reload, and confirm duplicate scanning or menu reopening does not pay again. Complete another report and verify a fresh follow-up appears. Test small screens and reduced motion.
