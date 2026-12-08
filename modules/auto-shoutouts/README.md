# Auto Shoutouts

## Outgoing chat

Requires Companion **1.9.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. Version 1.3.0 updates the native clip preflight; import current actions before using it.

Choose who receives a shoutout on their first qualifying Twitch chat message, and which effects it requests. Followed, manual and excluded lists are shared with the existing native commands. BRB reads the same followed/excluded lists; there is no second follow list.

## Set up

1. Install Auto Shoutouts and import its actions into Streamer.bot. Open its controls directly in Companion, or under **Chat** in Universal Dock if installed. Chat Routing is optional; clip playback and Local AI are optional.
2. Choose followed channels, manual additions, or both. Exclusions always win. Refresh followed channels explicitly when needed; opening settings, installation and reconnection do not refresh follows or send a shoutout.
3. Choose whether commands qualify as a first message. With **Wait for an ordinary message** enabled, a command is ignored until a later qualifying message. Set your command prefix, normally `!`.
4. Choose effects and save. Fresh configurations start paused with plain text selected. Enable first-chat shoutouts when ready. Existing shared lists and session eligibility are retained; no list is overwritten during initialization.

The broadcaster, connected bot and internal messages are skipped. A person gets one attempt per Streamer.bot session. Pausing and re-enabling does not clear eligibility. Existing manual clip shoutouts and incoming-raid bookkeeping continue to use the shared session ledger; their other behavior is unchanged.

## Effects

- **Chat text:** sent through your saved Basic Twitch or Chat Routing delivery choice. Basic needs no Chat Routing package. The template supports `{display}`, `{login}` and `{url}`. Saving or checking status never sends a sample to Twitch.
- **Local AI:** optional wording for chat only, using the installed Local AI service. If disabled, unavailable or unsuccessful, the configured template is used. This module does not start Ollama, select a model or warm it during setup.
- **Official Twitch shoutout:** independent of chat text. Twitch requires the broadcaster to be live and enforces cooldowns. Rejection is reported without automatic retry or queueing.
- **Clip:** uses Shoutout Clips and its saved player appearance/audio. It first checks featured clips, then recent clips if no featured clips exist. Only returned clips within the configured whole-second limit qualify. Another active video or clip causes this effect to skip; it does not stop or replace that player. Requires Shoutout Clips 2.4.0 or newer, current Engine/Play/Renderer actions and initialized renderer protocol. Missing/old imports skip clip lookup and playback without blocking other effects. Use its direct display, or allow it in Overlay Visibility when using the aggregate.

The settings page shows requirements for selected effects and reports missing, disabled or unverified native actions from Companion. It preserves drafts and permits saving unavailable optional choices; these warnings do not activate integrations. A known saved Routing choice is reported separately; when delivery choice has not been observed, open Outgoing chat settings rather than assuming Basic. AI status is an integration check, not proof that a backend/model can generate; execution retains template fallback. Official Twitch eligibility is checked by Twitch at dispatch.

Effects are independent: an unavailable clip does not undo chat or an official shoutout. Status describes dispatch, not proof that a viewer saw or heard it. Uncertain effects do not replay automatically.

## Lists and native commands

The followed list is read-only in the editor. **Refresh followed channels from Twitch** uses the connected broadcaster account and needs its followed-channel permission. It stages all pages before replacing the list. Failure, repeated cursors, timeout or limits retain the previous followed list. Manual additions, exclusions and session eligibility are not refreshed.

Add/remove manual entries or exclusions one login at a time. Removing a manual entry still allows someone who is followed; use **Exclude** to block them from first-chat shoutouts and BRB's followed-channel clip pool. List changes do not fetch clips or play anything.

Existing moderator/broadcaster commands delegate to this owner: `!syncfollows`, `!autosolist`, `!autosoadd login`, `!autosoremove login`, `!autosoexclude login` and `!autosoinclude login`. Explicit commands may send their administrative confirmation to chat; equivalent settings buttons do not.

If another editor or old command changes settings/lists first, a stale save is rejected and the draft stays available. **Discard and reload** loads the current saved choices.

## Session, Phone Deck and backups

**Clear session eligibility** requires confirmation and lets people qualify again on a future message. It sends no shoutout immediately. Streamer.bot restart resets the existing transient session ledger; recent message claims remain persisted to reject replayed event IDs. Do not clear eligibility to retry an uncertain effect until you have checked chat and player output.

Phone Deck optionally provides **Enable**, **Pause**, **Clear session** and a **status widget**. Add them in its editor; no cards appear automatically. The phone projection includes counts and status, with no channel lists, chat history or credentials.

Back up Streamer.bot's globals and native actions together, including `autoShoutouts.private.state` and the existing `autoShoutoutFollowedLogins`, `autoShoutoutManualLogins` and `autoShoutoutExcludedLogins`. Retain the transient session ledger during a controlled running migration. The module stores bounded request outcomes, not chat message text. No overlay, new service, credentials or private channel names are included in this package.

First-party code: Sethani, MIT.

## Independent maintenance (1.4)

Pause first-chat shoutouts is available directly in Companion and through the existing Phone card. Pause, confirmed Clear session, local Add/Remove/Exclude/Unexclude, settings and status each check only their own native wrapper plus Engine. Missing watcher, chat delivery, clip playback, AI, Enable or follow-refresh imports do not block unrelated maintenance. A list operation still needs its own wrapper.

Pausing preserves existing session claims. Clearing session eligibility still requires confirmation and only permits future qualifying messages to trigger effects; it sends none immediately. Local list edits retain the existing revision-conflict guard. Refresh follows remains explicit and confirmation-gated, requires Twitch credentials/API access at execution, and replaces the followed list only after every page succeeds. Import readiness does not certify those credentials. Shared-list changes still affect BRB’s other-channel pool.

Controls refresh readiness and retain existing request-ID acknowledgements, no automatic retry and dirty settings. Existing Phone controls/IDs/layouts are unchanged. Companion1.10 is required; this controls/metadata update needs no additional native import when the preceding current Auto Shoutout actions are already imported.
