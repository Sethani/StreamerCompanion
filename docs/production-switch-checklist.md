# Production switch checklist

December 8 publication is complete: [official release and verification](release-publication-20261208.md). Production adoption remains complete; Starting Soon is a separate known issue. Older no-publication statements below describe their original checkpoint.

Updated December 8, 2026. **Current stage: production switch complete; feature backlog work may continue. Starting Soon is a separate open bug deferred to the next stream setup.**

Goal: adopt one tested Companion bundle with real optional dependencies, preserving settings, native customizations, Phone cards and recovery state. This is the single active checklist. Detailed results belong in [the cohort review](optionality-cohort-review.md); historical checkpoints do not add release work automatically.

## Four release gates

1. [x] **Close the existing action review.** Module optionality and the recovery slices passed targeted local checks. The final 35-operation settings/startup batch passed actual Host/SDK, native and hidden-browser regressions. Three native-only adapters have explicit retained-gate dispositions; zero findings remain undispositioned.
2. [x] **Freeze and verify one compatible bundle.** Frozen local candidate: `companion/out/production-candidate-20261202`. Companion 1.10.0, exact host-file and 34 runtime module hashes, native import comparison and validation evidence recorded; development-only update-probe excluded. Complete `npm run check` and final native/browser regressions passed. Freeze changes except for an observed release blocker. This does not certify adoption or replace the next two gates.
3. [x] **Demonstrate upgrade and rollback.** Verified private backups and actual packaged-host installation on a disposable real-profile copy; restored all 2,740 baseline files byte for byte and verified the previous 1.4.1 host's module inventory. Persistent settings/Phone/native databases and custom bindings preserved. Native action-document update and selective import roundtrip verified; actual importer and service execution remain acceptance checks. [Procedure and limits](production-upgrade-rollback.md).
4. [x] **Accept and switch.** Operator confirmed the production switch is complete on December 8. Outstanding Starting Soon behavior is tracked as a separate bug, not an unfinished migration. Routing/avatar cold-start repair and off-air countdown rendering passed. Operator clarified music must autoplay on STREAM START, not scene entry; the agent's mistaken Starting Soon autoplay change was reverted. Preferred laptop/reconnect fixes retained; native Stream Launch music remains enabled. Verify the intended stream-start behavior on the next real use. Do not treat prior scene-entry playback as acceptance or repeat a full feature matrix.

## Candidate and evidence

Companion 1.10.1 (the tested UI-only follow-up to 1.10.0) and the 34 frozen runtime modules are **installed locally**. Local operator acceptance passed; final intended-stream acceptance is pending. The frozen adoption inventory is `companion/out/production-candidate-20261202/cohort.json`; source validation evidence remains in `verification.json`. Actual installation/handoff/live-check receipts are in the private rehearsal directory's `adoption/` folder. Native updates were selectively merged into the verified closed baseline, preserving private wrappers, binding fields and lifecycle ordering; actual startup loaded 333 actions without compile errors. No public release was created.

The final action scope matrix exercises the actual Host and browser SDK with only the operation's real imports present, then verifies missing/disabled/unverified actual dependencies fail closed. Native permissions, confirmations, ownership and no-retry safeguards remain authoritative. Exact remaining-action decisions are in [the bounded review](remaining-action-scope-review.json), including three native-only compatibility/command adapters that retain conservative browser gates. Regression logs and any failures are recorded in the cohort review. A passing static inventory alone does not close either of the first two gates.

Check-in's bot-exclusion fix and reviewed native recovery updates are installed; live botExclusionProtocol 1 was observed. Pokémon's Minior Meteor service update is installed. Historical counters/ledgers and Phone declarations/layout were preserved rather than reset. Module package installation alone is still not a substitute for native code updates in future adoptions.

## Limits and change control

December 8: [x] Phone Deck public connection accepted by the operator as done and working. Phone Deck 2.5.0 uses the enabled Cloudflare Access route plus Phone pairing. Prior checks verified unauthenticated Access challenges on deck/API and unpaired-origin rejection. Private backup and exact package hash are in `output/production-rehearsal-20261202/phone-tunnel-20261203/` in the personal repository. No public release was made. This acceptance does not close the intended stream-start gate.

December 8: Starting Soon still did not behave entirely as expected in real use; operator cannot recall the precise symptom and explicitly defers investigation to the next stream setup. The completed switch stays checked. Next setup: observe initial scene/routing/avatar before manual scene changes; separately observe countdown and Spotify at the intended stream-start trigger and preserve the matching logs. Music remains stream-start-only. Do not guess a fix or repeat broad tests while awaiting that observation.

Raffle Phone human checks remain explicitly deferred; additional-account draws and intended-stream Starting Soon acceptance are pending. Keep these visible and agree their disposition during acceptance; do not silently mark them tested or repeatedly request deferred work. Flames audio-leak investigation remains parked. The switch is complete; the operator explicitly wants feature backlog work to continue.

The pre-switch feature freeze has ended. Select new work from the remaining backlog with the operator; do not silently reactivate parked features. Publishing is separate and not authorized by this checklist. At the last verification Companion and Streamer.bot were open, OBS was closed. Acceptance recording changes no runtime state.

Implementation, rehearsal, installation and production adoption are complete. New backlog work is authorized in principle; preserve settings and retain the separate Starting Soon follow-up. Do not repeat the historical acceptance matrix.
