# audio-routing developer notes

## Implementation and migration reference

The existing Toggle action immediately flips the saved game preference and applies the entire managed routing plan. The dock checkbox is a draft until Save or Apply. The private Phone Deck compatibility bridge uses the same native action/state, without maintaining another routing map. The full Phone Deck migration is separate.

Configure calls retain `configJson` for Save/Apply and `audioRoutingMode` on Engine. An optional `requestId` is acknowledged as `lastRequestId` only with a persisted terminal `operation`; dispatch alone is not success. OBS request errors and verified per-source readback failures appear in results; missing inputs are skipped. Partial/unknown outcomes are not retried automatically. Refresh before retrying after a timeout. Removing the module does not delete Streamer.bot globals.

Private classifications, device IDs, capture targets, credentials and OBS snapshots are not included in the package. The installer handoff backs up data, removes only the duplicate legacy shared-initializer call and makes the old Node endpoints delegate to Streamer.bot. Phone pairing/cards/certificates remain in place. First-party code: Sethani, MIT.



Listener protocol1 (Audio Routing2.1.0) adds two triggerless wrappers and optional Phone Deck toggle/status. Config v2 gains default-disabled listener {enabled,deviceId,volume,sources}; old track contracts and Phone Deck revisions remain unchanged. Windows render endpoint enumeration is read-only and local to Streamer.bot; remote OBS device discovery is not supported. Plugin detection uses GetSourceFilterDefaultSettings audio_monitor.

Listener Apply is separate from track Apply. Only marked Companion - Listener mix filters may be changed. Silence all owned filters before a device change/enable, then create missing filters at volume0 and verify settings before requested level. Do not call SetSourceFilterEnabled on an already mute-linked filter: Audio Monitor mute mode2 couples that switch to parent mute. linked=false prevents listener level from changing parent volume; source mute drives plugin output. Reading/reconnecting/initializing never creates or changes filters. Missing device/capture feedback are rejected after silencing; failed silence stops enabling. Unknown create is never automatically replayed; an explicit retry discovers the marked filter. Test with test-listener-audio-engine.ps1, test-phone-listener.js and electron-audio-routing-smoke.js. Actual listening/plugin callback acceptance remains a separate operator check.


2.1.1 live correction: Create with mute0/volume0; query parent mute; align filterEnabled only while neutral (mute0), then set mute2 at volume0 and verify the parent stayed unchanged before raising listener level. Existing mute-linked filters never receive SetSourceFilterEnabled. This also recovers an unknown create that left a neutral marked filter. listenerSafeSetup1 gates UI/Phone toggle until corrected native import. Synthetic harness now simulates the observed initial-muted source regression; live silent probe verified the corrected order.


## Independent controls foundation

This package requires Companion >=1.5.0 and treats Universal Dock as optional. Native action bodies, identities, state and Phone Deck declarations are unchanged. Host-owned /api/public/runtime/v1/ provides the transport, registry and styles for browser modules; old Dock shared URLs remain host compatibility aliases. Local AI already serves its own settings assets. Test the actual package with only this module installed, including settings/data preservation and missing-Dock behavior. No reimport is required solely for this foundation update.
