# Media renderer ownership review - November 30, 2026

Update: Video 2.7 and Shoutout Clips 2.4 now implement request-bound claims in the local Companion 1.9 candidate. Native concurrent/persistence/stale-completion and direct/direct, aggregate/aggregate, mixed browser tests passed. Video aggregate dependencies are optional. The table below records the earlier findings that motivated the change; they are not the current implementation state. Migration/human acceptance and the full optionality gate remain pending.

This review is source-only. It does not change running OBS sources, ownership records or playback. Optional dependency labels do not establish renderer exclusivity.

| Renderer | Existing mechanism | Decision |
| --- | --- | --- |
| Sound Player | Native Renderer claim binds a request identity and startedAtMs to a rendererId. Browser starts silent, records the initial snapshot as observed, claims a new request, and plays only after seeing its own acknowledged rendererId. Disconnect silences; completion identifies the request and owner. | Retain this contract and its existing standalone/aggregate options. Future shared work must preserve its no-replay behavior. |
| Embedded Widgets | Persisted service render-owner record, parent/aggregate routing authority and heartbeat/recovery checks. Unconfirmed ownership requires an explicit closure/recovery handoff. | Keep its current genuine aggregate/routing requirements until a standalone authority design and migration are implemented. No inferred takeover or timeout-only clearing. |
| Video Player | Browser consumes a visible shared current object and immediately loads/plays its src. Native Play/Stop use startedAtMs/BRB request identity, but there is no per-renderer claim. Aggregate creates one iframe per module per document, not one renderer across documents. | Keep existing package requirements for now. Before the final migration candidate, implement and test request-bound exclusive consumption for direct and aggregate views. Merely removing dependencies could expose another simultaneous playback path. |
| Shoutout Clips | Direct iframe/embed renderer consumes shared visible clip state. Current optional aggregate dependencies already allow direct views, but no exclusive renderer claim is present. Expiry bounds the clip lifetime; it does not prevent two documents playing together or replaying a current clip after reload. | Treat ownership hardening as an existing release-gate gap. Preserve user player choice, durations, BRB/Self Clips request identities and clip-cycle history. Do not add a second player or silently switch embedding providers. |
| Avatar, Controller, Countdown | Non-audible displays already have direct paths. Avatar direct-only package was tested; Controller and Countdown keep optional aggregate integration and separate feature declarations. | Retain direct use. Explain scene visibility and avoid unnecessary duplicate visual sources. A feature readiness row does not prove actual on-screen visibility. |

Evidence: modules/sound-player/web/overlay/app.js and streamerbot/sound-player-engine.cs; modules/embedded-widgets/service/render-owner.js and aggregate integration; modules/video/web/overlay/app.js and streamerbot/video---engine-0.cs; modules/shoutout-clips/web/overlay/app.js; modules/universal-overlay/web/overlay/app.js.

Widget update: Embedded Widgets 1.2 now has an explicit saved Direct/Aggregate choice. The direct route uses the same durable owner/recovery record; route changes require disabled widgets and an idle/recovered owner. Aggregate parent authority remains intact. Standalone, mixed-route, lost-release/restart and CLOSED recovery tests passed in isolated setups. Human adoption/acceptance is still pending.

## Required next acceptance

1. Only one acknowledged renderer may play a given request, across two direct views, two aggregate views, or one of each.
2. Opening/reloading/reconnecting a view must not replay an already active or observed request. No automatic fallback renderer after an uncertain claim or playback outcome.
3. Native claims/completion must be serialized and scoped to the exact request and renderer. Late responses, stale completion, Stop or takeover must not affect newer/manual playback.
4. Browser disconnect/closure must silence locally. Recovery must preserve uncertainty and existing durable intent semantics; no data/clip-cycle reset.
5. Preserve duration rounding, BRB weighted selection, shared self-cycle histories, media library/presentation/volume, command permissions, Phone Deck identities and existing aggregate scene rules.
6. Old imports must fail safely with clear update guidance. Tests use synthetic media/native endpoints and isolated profiles. Real handoff requires the already established off-stream closure protocol during eventual adoption.

Spotify is service-owned device playback, not an OBS media renderer. Its existing scene/countdown/manual ownership is covered by separate tests; making native chat/scene actions optional must not bypass that owner.
