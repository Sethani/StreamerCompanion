# Wheel

## Outgoing chat

Requires Companion **1.9.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. Version 2.7.0 updates the native engine and adds an optional Wheel - Result Sound action. Import the current actions before using the new sound integration.

Create saved wheels with weighted entries, then spin one on your stream. Configure its timing, position, appearance and result sound from the dock. The same profiles can be used by commands, rewards, subscriptions and Phone Deck.

## Set up a profile

1. Connect Companion to Streamer.bot's local WebSocket server. Install Wheel from **Catalogue**, expand its **Installed** row and choose **Import into Streamer.bot…** to import the core actions, triggerless adapter and Retry Checklist action. Back up Streamer.bot and the saved `portable.wheel.profiles` / `portable.wheel.state` globals first.
2. On a fresh or required engine import, run **Wheel - Initialize** once to load saved profiles; it also runs at Streamer.bot startup. Version 2.2.0 requires the updated native import for checklist support. Existing settings and action IDs are preserved. Requires Companion 1.6.0 or newer; no module service is needed.
3. Choose **Open controls**, or select Wheel in Universal Dock. Pick a Profile or use **New**; Duplicate copies the selected profile. Set Profile name and use **Add entry** for each result label/weight.
4. Positive weights determine relative chance: weight 2 is twice as likely as weight 1. Zero-weight entries are not selected, and a wheel needs at least one positive entry. Review Minimum spin, Maximum spin and Result display durations.
5. Adjust Position and size and Appearance, then **Save settings**. Reset buttons change the draft and still need Save. **Import** loads a settings export into a draft for review; **Export** creates a JSON copy of your settings. Keep private profile data out of public exports.
6. If you want audience animation, use the Wheel direct display or your existing [Universal Overlay](../universal-overlay/README.md) source. For the aggregate, allow Wheel in [Overlay Visibility](../source-modules/README.md). Headless result selection needs neither display.

## Preview deliberately

**Preview spin** displays the chosen profile on the actual overlay, including OBS wherever visible, and can play its result sound. It saves unsaved settings first. Optional test user supplies a display label; no real viewer/chat request is required. **Clear** removes the local display. Test at a time when the real visual/audio output is appropriate.

The Status and Last result fields show the current run and selected label. Profile settings, weights and the transparent animation are retained across package updates. Version 2.7.0 uses optional Sound Player audio; configure a result sound explicitly.

## Prepare your own trigger adapter

Select the saved profile and use **Copy profile slug** in the Trigger adapter panel. The slug is the internal profile key, which may differ from its display name.

In Streamer.bot, duplicate **Wheel - Trigger Adapter**, rename the copy for its intended purpose and replace its **profile** Set Argument value with that slug, without percent signs. Keep wheelActionMode set to trigger-spin and its immediate call to Wheel - Engine. Attach the trigger to your copy; leave the imported template untriggered so it remains reusable. It passes userName (or user) from the trigger, spins the selected profile and waits for its selection duration.

## Command, reward and subscription examples

Use separate adapter copies when different triggers need different profiles or rules:

- **Chat command:** create a command such as !wheel in Streamer.bot's Commands tab, choose its permissions/cooldown, then add **Core → Commands → Command Triggered** to the adapter copy and select that command. The fixed profile argument selects the saved wheel; the command sender supplies the user context. See the [Command Triggered reference](https://docs.streamer.bot/api/triggers/core/commands/command-triggered).
- **Channel points:** configure your intended channel-point reward, then add **Twitch → Channel Reward → Reward Redemption** to its adapter copy and select that exact reward. Do not select Any unless every reward should spin this wheel. Redemption Updated and Automatic Reward Redemption are different events; avoid a second handler for the same reward. See [Reward Redemption](https://docs.streamer.bot/api/triggers/twitch/channel-reward/reward-redemption).
- **New subscription:** add **Twitch → Subscriptions → Subscription** to its adapter copy and choose the intended tiers. Resubscription and Gift Subscription are separate triggers; add them only when deliberately wanted, avoiding overlap with gift-bomb handling. See [Subscription](https://docs.streamer.bot/api/triggers/twitch/subscriptions/subscription).

These recipes create real stream behavior when enabled. This package never creates/enables personal commands, rewards or subscription handlers. A spin does not itself refund/complete a reward, perform a result-specific task or announce a chat result; that automation belongs to your own caller.

## Use the selected result

The engine records the selected label in `portable.wheel.state` at `payload.currentSpin.result`, together with the spin ID, profile, user and start/end timestamps. It also sets an engine-local **result** argument before waiting for the spin duration. The dock displays the chosen label after selection completes.

Immediate visual Run Action argument propagation was verified in Streamer.bot 1.0.7 using a triggerless child that sets a synthetic argument and a parent that logs it. In your adapter copy, add Set Argument for **result** with an empty value before its Wheel - Engine call, keep **Run Action Immediately** enabled, then use **%result%** in optional downstream steps after that call. Check that result is nonempty before announcing or acting on it; an invalid profile or failed spin must not reuse an older inherited value.

Keep immediate execution enabled for this recipe. Queued calls need their own completion strategy. For advanced work reading persisted spin state, match its ID/profile/timestamps to the intended spin: another spin or Clear can replace the current state, so an uncorrelated latest result is not proof of your caller's outcome.

## Phone Deck and backup

[Phone Deck](../phone-deck/README.md) optionally offers spin for an existing profile, Clear and status. Add cards explicitly; missing profiles stay unavailable and no cards appear automatically. It uses the same weights, animation and sound. Commands report Requested because these native actions have no matching durable completion acknowledgement; inspect status before retrying an uncertain result.

If nothing appears, check required imports, saved positive-weight entries, profile slug and scene routing. Back up actions/profiles/state before engine changes. Updates preserve profiles, settings and presentation; removing the package does not delete saved globals. Restore Streamer.bot profile files only while it is closed.

First-party code/design: Sethani, MIT. No credentials, viewer history or OBS profile is bundled.

## Optional personal checklist additions

Install/import Redeem Checklist 1.1.0, then enable **Add this profile’s selected results to Redeem Checklist**, choose its category and save. Every existing profile starts with this option off. Actual command, trigger-adapter and Phone Deck spins use the saved choice; **Preview spin** explicitly creates no checklist item. A custom caller can override with boolean `addToChecklist`.

The selected result is added when the spin is accepted, independently of animation or audience announcements. Title combines profile/result; details retain the result and context retains the triggering user. It is a personal item, with no Twitch fulfil/refund. The exact spin ID prevents duplicate delivery; different spins with equal results remain separate.

Checklist delivery status is shown in the editor. An unavailable owner or lost result does not reroll, silently retry, send chat, or refund anything. **Retry existing checklist addition** resubmits the retained ID and frozen result. Reload, Initialize, Configure and Clear preserve the bounded result ledger and never retry it automatically. Up to 256 additions are retained for recovery; expired recovery entries are not replayed automatically.

Phone Deck also discovers **Retry Wheel checklist addition** (confirmation required) and **Wheel checklist status**. Retry reports Requested; inspect status/the checklist for the actual result. Existing cards remain unchanged. No private details, full history or credentials are projected onto the phone.

Back up `portable.wheel.profiles`, `portable.wheel.state` and the checklist global before importing or rolling back. This local candidate still needs native imports and operator checks; synthetic tests do not certify actual viewer effects.


## Per-result checklist destinations

Wheel 2.3.0 lets each result choose **Use profile default**, **Do on stream**, **Long-term backlog** or **Don’t add**. The profile checklist toggle is still the master switch and defaults off. A result set to Don’t add is excluded even when a native caller explicitly enables additions. Preview spins never add an item. Existing results inherit the saved profile destination. Save explicitly after choosing destinations.

Import the Wheel 2.3.0 actions and run Initialize before saving with this editor; an older native engine would discard per-result choices, so saves are blocked until the updated engine reports support. The destination is frozen with the selected spin for retries. The existing Phone Deck retry/status controls keep their identities and work with these results; no cards are added automatically.


Wheel 2.3.1 fixes the saved-settings warning when selecting a different profile. Profile navigation does not count as an edit. Save waits for the native saved configuration to match before reporting success; a queue acknowledgement alone is insufficient. This page update keeps native engine2.3.0 and requires no new action import.

## Saved trigger bindings (2.4.0)

Trigger bindings make the profile, announcement and checklist choices reusable. Commands, aliases, permissions, cooldowns, event types, tier/range filters and reward definitions stay in Streamer.bot. Saving a binding never creates or attaches a native trigger. The original direct Trigger Adapter and compatibility modes remain supported.

1. Open **Trigger bindings**, choose **New binding**, and select a saved profile. New bindings start paused with announcements off.
2. Choose whether to skip a running animation or explicitly replace it. Native binding calls serialize through the existing Wheel engine; the busy choice applies when the call reaches it. There is no new persistent event queue.
3. Choose **Use profile setting**, **Do not add for this binding**, or **Add for this binding** for checklist delivery. Per-result destinations still apply and **Don’t add** always excludes a result. Category comes from the selected result/profile.
4. Optionally enable an announcement. Basic Twitch delivery is included; Chat Routing is optional. Templates support {user}, {result} and {profile} (profile display name). The result is captured from this exact spin and announced after its spin duration. Missing chat does not reroll or undo the checklist item.
5. Save, then use **Setup**. In your Streamer.bot wrapper, set argument **wheelBindingId** to the shown ID, then run **Wheel - Run Binding** immediately. Attach the command, channel-point reward, subscription, raid or other event in Streamer.bot with your chosen filters. Keep permissions and cooldowns there.

**Preview settings only** shows synthetic wording locally without a spin, chat message or checklist addition. The original Preview spin still plays the wheel with checklist delivery explicitly off; it does not run a binding announcement. Editing profiles and editing bindings are separate saves. Stale binding saves preserve the draft and require reload. A removed profile stays missing: a binding never silently chooses another wheel.

### Event identity and recovery

Provide a stable unique event ID as **wheelEventId**, or use a trigger carrying redemptionId, msgId or messageId. API/Phone Deck callers use their requestId. Repeated recent IDs for the same binding cannot reroll, reannounce or duplicate checklist delivery; different bindings remain independent. Up to256 event outcomes are retained. Events skipped while paused/busy are not replayed when enabled/free.

Some native sources do not expose an event ID. **Allow triggers without an event ID** is an explicit choice that treats each native action invocation as a new event. Stable IDs are still preferred when present. Without one, duplicate platform deliveries cannot be recognized; the module does not invent a user/time-based identity that could swallow legitimate events.

A durable claim precedes spinning. An interrupted/unconfirmed event never retries automatically on status refresh, reload, import or restart. Inspect Wheel/checklist output before issuing a new independent event. Existing checklist recovery uses the frozen spin ID and result; it never spins again. An announcement is attempted at most once; its dispatch is not proof of chat delivery. There is no automatic announcement retry.

Phone Deck adds a confirmed **Run a saved Wheel binding** form, confirmed **Enable Wheel binding**, **Pause Wheel binding**, and a status widget. Existing cards retain their identities. Native trigger permissions still govern native invocations; a confirmed phone run is a separate explicit operator action. Private announcement templates and event history are not projected onto the phone.

Back up **wheel.triggerBindings.private** with profiles, native actions and checklist state. Corrupt binding settings are retained for recovery and disable bindings while leaving ordinary profile controls usable. Existing private wrappers require a reviewed migration preserving their IDs, triggers, filters, enablement and native command permissions; public packages do not attach personal native events.

Streamer.bot references: [Run Action](https://docs.streamer.bot/api/sub-actions/core/actions/run-action), [Subscription trigger](https://docs.streamer.bot/api/triggers/twitch/subscriptions/subscription), [Raid trigger](https://docs.streamer.bot/api/triggers/twitch/raid/raid).

## Optional result sound (2.7.0)

Wheel can use [Sound Player](../sound-player/README.md) 1.2.0 or newer for a custom result sound. Add/register your sound there, then in Wheel enable **Optional result sound**, choose it and set the volume. Save explicitly. This setting applies to all profiles and defaults off; existing installations remain silent until a sound is selected. Wheel no longer plays its bundled MP3. There is no fallback when Sound Player is absent, no sound is selected, or playback is unavailable.

Keep the Sound Player renderer open for audible output. Each spin captures its configured sound choice. Clearing or replacing the spin before its result prevents an old sound request. A wheel view observing a new spin requests sound at the result. With no wheel view, result selection still works and no sound request is made. Opening/reloading/reconnecting to an existing result is silent. Multiple views share a durable native claim and one Sound Player request per spin. A busy/rejected or uncertain playback outcome is not retried automatically and never rerolls the wheel. Volume multiplies Sound Player master volume. Settings and capability status do not prove audible output.

Profile editing and headless selection need no Dock, Phone Deck, combined overlay, Sound Player, Checklist or Chat Routing. The editor reports these optional effects independently. Binding announcements use the saved Basic Twitch or Routing choice; Basic does not need Chat Routing. Checklist failure retains the selected result and the existing explicit retry uses that result, never a new spin. The new sound wrapper is optional for core readiness; older imports cannot edit its switch. No Phone Deck cards or control IDs change.

## Independent recovery controls (2.8)

Clear needs only the Wheel Engine and Clear actions. It clears the current wheel display without invoking Sound, chat or Checklist, and keeps retained checklist additions. Missing Spin or optional integrations do not block it.

Retry existing checklist addition genuinely requires Redeem Checklist and its Engine/Add Local imports, plus Wheel Engine/Retry Checklist. It uses the retained result, destination and original spin ID; it never spins again. The owner deduplicates that identity, including recovery after an item was created but its receipt was lost. This is explicit operator recovery; opening or reconnecting controls does not retry anything.

Recovery buttons use fresh verified action readiness and are disabled when disconnected or busy. Clear shows success only after newer idle-state readback. Checklist recovery shows confirmation only when the retained addition is completed; unconfirmed results remain inspectable and are not automatically resent. Unsaved profile edits survive these operations and delayed startup refresh. Phone controls preserve their existing IDs/layout and Requested acknowledgement semantics.

Requires Companion1.10. This update changes editor/metadata only; no additional native import is needed when the preceding current Wheel/Checklist actions are already imported. Prior optional sound/checklist imports are still required for their selected features.
