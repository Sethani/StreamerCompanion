# Feature availability contract

Companion 1.8 evaluates a module's optional `features` independently from its legacy base state. Feature inspection is read-only: it does not install/start providers, run native actions, query viewer globals, select an output owner or grant dispatch permission.

A feature declares `id`, `name` and optional `modules` version ranges, `streamerbot: true`, `actions`, `service: true` and boolean `health` field names. A native `actions` map names only its own module or a feature-scoped module integration. Its action names must belong to the owner's required/optional action inventory. An explicit action map replaces the legacy whole-module action requirement for that feature; omitted maps retain the owner's required actions.

```json
{
  "id": "title",
  "name": "Set stream title",
  "streamerbot": true,
  "actions": { "phone-deck": ["Phone Deck - Set Stream Title"] }
}
```

The manifest must also declare that action in `streamerbot.requiredActions` or `optionalActions`. Foreign action owners must appear in the feature's `modules` and the module's required/optional integrations. Unknown owner contracts are unavailable, not implicitly trusted.

Native inspection preserves enabled status from GetActions. Missing, disabled, unknown/malformed enabled flags and duplicate/ambiguous names produce different reasons. Only explicit boolean true counts as verified enabled. The public registry contains evaluated feature rows and only manifest-declared action observations; unrelated native action inventory is never projected. The legacy getActions helper still returns names by default.

Own-package damage/host incompatibility still blocks features. Missing unrelated imports do not block a feature with an explicit action map. Existing whole-module readiness remains for older consumers; this is an additive contract, not a replacement for runtime validation. Configuration features need not declare native actions.

Service features probe only current host-owned child processes, cache observations briefly, and fence snapshots to the current PID. They never probe stopped/conflicting registrations to infer another installation's readiness. Health fields require exact boolean true. Installed settings pages and the public registry share evaluated rows. Catalogue summaries contain labels only and say checks happen after installation; older summaries remain supported.

Presence/enabled checks do not prove native protocol compatibility, current renderer ownership, credentials, scene validity, media eligibility or audible output. BRB, Self Clips, Named Timers and other owners retain their protocol/dispatch checks. Some dependency failures can still conservatively block a scoped integration; broader per-module rollout and shared protocol observations remain planned. Phone Deck retains its per-control native/service checks; feature declarations do not grant permissions or add cards.

Bouncing Avatar supports a direct local renderer without aggregate/routing packages. Its optional aggregate route still uses Universal Overlay and Overlay Visibility. This does not change Widgets or Sound ownership rules.

Verification: `npm --prefix companion run check:feature-actions`, the broader source suite, standalone/aggregate Avatar browser checks and minimal-install package checks use disposable profiles and synthetic native/OBS endpoints.

## Browser dispatch in Companion 1.10

The public registry adds actionReadiness only for registered UI actions explicitly covered by validated own-action feature scopes. Values come from host-evaluated rows, never static UI metadata or the full private native inventory. An action is available when at least one complete declared scope is positively verified. The SDK refreshes the registry before dispatch and keeps the registered-action boundary. A positive scoped action can proceed through streamerbot-required/verification-unavailable base states; broken/incompatible packages and genuine missing required dependencies remain blocked. Missing/disabled/unknown feature requirements block the action even when the legacy module state says ready.

Unscoped actions/packages retain the legacy whole-module gate. This is a readiness gate, not an authorization grant; native permissions, argument checks, ownership, acknowledgements and no-retry rules are unchanged. No alternative handler or transport is selected. Host and legacy Dock SDK URLs still serve identical current bytes; registry/styles remain byte-identical to the original SDK, while the transport now has explicit scoped opt-in and behaviour-tested legacy import gating. Previously loaded pages need a fresh load of the new host SDK for this dispatch change.

### Shared chat sender operations

The seven shared chat senders declare a chat-settings scope containing only their sender action. Status and configure operations intentionally require no delivery adapter. Because actionReadiness combines scopes for a single entry point, positive readiness does not certify that a send will succeed: the native sender validates its operation and saved delivery policy before dispatch and never falls back or retries another path. The Basic/Routing feature rows remain separate delivery diagnostics. Missing or unverified sender action still blocks settings dispatch.
