# Native automation ownership and cleanup roadmap

November 22, 2026. The operator requested a review of uncovered Streamer.bot actions and hidden configuration choices. This pass implements the audit and roadmap only: it does not change native actions, triggers, settings, viewers' data or running applications. Keep simple commands and intentional private hooks native; prioritize automation choices rather than packaging everything.

## Verified inventory

The read-only comparison found 257 native actions and 49 enabled commands. All action IDs/enabled flags matched the persisted inventory. Ownership is based on stable IDs in the current 31 module exports, including the local checklist/Wheel candidate; this is not a claim that every live code body was independently extracted or that every action ran.

| Disposition | Actions | Treatment |
| --- | ---: | --- |
| Module-owned | 164 | Keep current owner; do not create a competing implementation. |
| Supported native callers | 23 | Retain wrappers and simple commands into module functions; document bindings. |
| Other retained native helpers | 3 | Keep native unless a concrete missing choice is identified. |
| Private lifecycle/bookkeeping hooks | 3 | Preserve startup ordering, shutdown isolation and bookkeeping. |
| Uncovered automation | 37 | Surface policy/settings/bindings or explicitly document why they stay native. |
| Compatibility framework | 3 | Retain until its actual clients and initialization responsibilities are migrated. |
| Parked feature actions | 19 | Writing/TTRPG remain deferred; preserve data and review automatic entry points. |
| Retirement candidates | 5 | Four dropped Stream Together actions and one disabled preview-maintenance action. Candidates are not deletion approvals. |

There are 93 actions outside exports, 90 with their enabled flag set. That does **not** mean 90 running obsolete automations. All retirement-ready flags remain false. A missing trigger is not evidence of an unused action: inspect native/inline callers, dynamic calls and saved clients first.

The private per-action inventory records stable ID, owner/disposition, enablement, triggers/commands, incoming/outgoing references, configuration-key evidence, saved client references, shared-state consumers and unresolved/dynamic calls. It deliberately excludes raw C# bodies, webhook/credential values, native globals, chat content and URL query parameters. Detailed native identifiers/client configuration remain outside this public repository.

## Concrete findings

- **Enabled `!watch` has an unresolved inline-method reference.** Its enabled Execute C# Method step requests `WatchTwitchClip`, but the referenced C# block is absent from the persisted action inventory. Static inspection establishes the dangling reference; no live clip command was executed. Repair its caller against the current clip owner in a separate controlled change.
- **Auto Shoutouts is an uncovered shared owner.** Followed/manual/excluded lists and first-chat behavior live in private actions. BRB already reads the followed/excluded globals. A future settings UI must reuse that owner/state rather than make another list or silently resync it during setup.
- **General chat-to-media behavior is split.** Walk Ons already supports named-viewer first-chat entrances. The separate private keyword/video example belongs to generic rules: anyone or selected viewers, first ordinary/qualifying message, optional message conditions and selected sound/video. Birthday is a configuration example, not a new module or hardcoded calendar feature.
- **Wheel event policy remains private.** Existing wrappers choose fixed profiles and announce results. One binding shares trigger type 107 with the incoming-raid handler. Review actual event labels/filters before moving bindings; do not silently remove or reinterpret them.
- **Twitch ad policy is outside Companion controls.** The native scheduler has settings for automatic scheduling, break length, interval, warnings and snooze, with native Countdown integration already migrated. Expose those existing choices; keep Twitch advertising distinct from BRB promotional media.
- **Reward provisioning is still a private workflow.** One action creates disabled replacement rewards; another finalizes/enables them. Managed routing/category/language choices and migration-only provisioning must be separated, previewed and explicitly applied. Local personal items remain distinct from platform rewards.
- **Other automatic behavior needs a documented owner.** Chat sound effects, follower messages, First notifications/counters and timed plugs have policies/templates outside module UI. Simple informational/chat/consent commands can stay native.
- **Deferred/dropped startup remains.** Shared initialization reaches Writing and TTRPG initialization. Dropped Stream Together retains its own enabled startup initialization. Park unwanted execution only after tracing references; retain all saved data and rollback.
- **Old URLs still have real saved consumers.** Saved OBS configuration references the compact checklist on the native HTTP host and deferred TTRPG views on old hosts. Preserve the compact layout and its missing add form; investigate state freshness independently. An old look or port is not a removal criterion.
- **Old URL literals are not proof of active use.** The birthday example contains a retired-HTTP guard; the current startup script retains legacy variables/guarded paths. Preserve the noninheriting launcher fix. The sound bridge uses a dynamic `Sound Player - …` dispatch, not a missing literal action.

## Bounded follow-up queue

These are planned slices, not changes performed by this audit. Keep the outstanding personal-checklist/Wheel human acceptance separate.

1. **Correctness before retirement:** review/repair the dangling `!watch` caller; diagnose the compact checklist's stale/different display against the single current native state. Keep its size/appearance and omit creation controls. Validate fresh/disconnected/reconnected state and guarded local/Twitch resolution with synthetic fixtures; do not run a live viewer effect automatically.
2. **Shared Auto Shoutouts settings first:** expose enablement, followed/manual/excluded membership, selection and first-chat policy, and choices for text/AI/official shoutout/clip effects. Preserve current lists and behavior on adoption. Keep old commands as delegates into one owner, and document BRB's read-only shared-list dependency. Setup/status must not send chat or refresh follows implicitly.
3. **Generalize Walk Ons/chat-media rules:** retain named entrances and add general rules for anyone/selected people with optional conditions. Reuse existing Sound/Video owners, busy rejection and accepted-playback eligibility. Rule/person/session identity and matching priority must be explicit; test must not consume eligibility. New rules stay off until configured. Migrate the private example only after the equivalent rule is reviewed.
4. **Wheel bindings as choices:** expose event-to-profile, announcement and checklist behavior together. Preserve event filters, existing cards, profiles and native identities. Keep previews inert with respect to checklist creation. Test duplicate/burst events, retries and one-result/one-item behavior without real subscriptions or spins.
5. **Ads and rewards in separate slices:** expose the existing scheduler settings/status without creating another scheduler; use read-only previews and explicit controls for real effects. Provide managed reward mapping separately from one-time replacement/finalization tools. No ad run, reward creation/enablement or fulfilment is an effect of setup, refresh or reconnection.
6. **Park/retire verified leftovers last:** disentangle duplicate/shared initialization responsibilities, then park dropped/unused entry points with backed-up stable IDs and data retained. Keep compatibility until known compact/OBS clients are accounted for. No deletion follows from the current classification alone.

## Repeatable audit and validation

Run `scripts/audit-native-ownership.js` with explicit native `--actions`, private new `--output`, and optional `--live`, `--phone`, `--obs` and `--launcher` inputs. The CLI refuses existing output directories and outputs under native application data. It reads only GetActions/GetCommands from an unauthenticated loopback endpoint; it never dispatches an action or reads native global values. Generate detailed output outside the public repository.

The tool reports unresolved literal/ID/inline references and marks dynamic dispatch separately. Shared key matches are evidence of a possible state dependency, not proof of writer ownership. OBS snapshots describe saved configuration, not whether a browser document is currently loaded. Static repository URL literals do not prove runtime network calls.

`test-native-ownership-audit.js` covers immutable inputs, package ID ownership, named/inline references, ambiguous/missing targets, disabled parent context, dynamic-prefix handling, saved-client/shared-state evidence, live metadata differences, private-content exclusion and the read-only request allowlist. Future runtime slices require their own synthetic contracts and bounded operator acceptance; do not repeat unrelated accepted hardware/Widgets checks.

## November25 — General chat-media implementation checkpoint

Walk Ons3.1.0 adds generic message/audience/frequency/media rules and a local installed editor preview, with native import/operator review pending. Existing named entrances retain priority, roster, eligibility and Phone Deck revisions. New rules start paused; private keyword automation is unchanged. Its migration still requires review of an equivalent generic rule. No retirement or unrelated automation change follows from this implementation.

## November25 — Wheel binding implementation checkpoint

Wheel2.4.0 now exposes reusable profile/announcement/checklist/busy/identity policies, leaving native commands, permissions, cooldowns and event filters in Streamer.bot. Local package installed; native import/acceptance pending. Private migration preserves existing wrapper IDs and all filters, including the incoming-raid type on Sub Spin, and replaces only their spin/announcement delegation. No public event defaults or command definitions are added. No actions are retired; saved native chat helpers remain untouched.

## November25 — Optional ad display

Operator is happy using the Twitch ad scheduler and requested optional on-screen remaining time; explicitly selected a separate Named Timers card. Ad Break Timer1.0.0 observes confirmed Ad Run events and delegates one absolute-end owned timer to Named Timers1.1.0. It has no scheduler/commercial/chat API. Existing ten private Ads actions, ad settings/commands and startup Countdown coupling remain unchanged. Four Phone Deck display controls; no new command permissions or scheduling owner. Native import and operator display acceptance pending.
