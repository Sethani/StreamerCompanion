# Walk Ons

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. Version 3.3.0 updates native player preflight; import its current actions before using this behaviour.

Give a viewer a sound or video entrance on their first ordinary chat message each stream. Commands beginning with `!` are ignored; an entrance skipped because media is busy remains eligible.

Find Walk Ons under **People** in Companion and Universal Dock.

## What you need

- Companion and Streamer.bot, with the local Streamer.bot WebSocket connected. Universal Dock is optional.
- The Walk Ons actions imported into Streamer.bot.
- [Sound Player](../sound-player/README.md) 1.2.0 or newer for sound entrances, [Video Player](../video/README.md) 2.7.0 or newer for video entrances, or both. Import the selected player’s Engine, playback and Renderer actions. Initialize Video to publish its current renderer/guarded-request protocols.
- The selected player’s supported persistent browser renderer. Video may use its direct display or [Universal Overlay](../universal-overlay/README.md). If using the aggregate, allow the player in Overlay Visibility. A settings page is not a playback renderer.

The editor shows readiness for the currently selected entrance/rule type. Missing, disabled or unverified actions are reported separately for each player. Warnings do not prevent editing/saving or reset eligibility; opening/refreshing controls does not play media. Native preflight checks presence and Video protocol immediately before dispatch, while enabled flags come from Companion’s action observations. Presence does not certify an active renderer or audible output.

Video-only entrances do not need Sound Player. Sound-only entrances do not need Video Player. Phone Deck is optional. Walk Ons has no separate audience overlay or service; the selected player renders the entrance.

## First setup

1. Install Walk Ons and choose **Import into Streamer.bot…** in Companion. In Streamer.bot's **Import** window, paste into **Import String**, review and import. Its **Chat Watcher** listens for chat messages; you do not need to add a second chat-message trigger.
2. Prepare the player first: add media, refresh its library and save. Prepare its display; when using Universal Overlay, enable the player in Overlay Visibility for the intended OBS scenes.
3. Open Walk Ons **Controls**. Enter the viewer's Twitch login without a display-name decoration.
4. Choose **Sound**, **Weighted sound pool** or **Video**. Select the saved sound/video, choose a saved Sound Player pool, or use the inline weighted choices.
5. Set **Volume**, an optional video **Title**, and **Enabled**, then press **Save**. An empty Walk Ons video title uses the login followed by "has entered chat".
6. Use that person's **Test** button off-stream. Test follows the same busy/availability rules but does not consume first-chat eligibility.

**Refresh audio** refreshes the Sound Player library; add and register sounds in Sound Player. **Refresh state** reloads saved assignments and session status.

## Entrances and eligibility

With **Once per person per stream** enabled, an accepted normal entrance marks that login used. Later messages stay silent. Disabled assignments do not play. Missing players, rejected requests and busy media leave the person eligible.

The default is once per stream. Turning the option off allows later ordinary messages to request another entrance when media is free. Save the behaviour setting explicitly.

- **Reset** on a person makes that person eligible again.
- **Reset all eligibility** clears the session for everyone and asks for confirmation.
- **Test** never marks someone used.
- Editing assignments, refreshing controls or discovering phone controls does not reset the session.
- Streamer.bot startup resets the session through the supplied Initialize action. If you also want a going-live reset, wire it explicitly as below; existing personal going-live wiring remains separate.

A viewer's audio volume is multiplied by Sound Player master volume. Zero is valid. Video entrances use the person's Volume instead of Video Player's default volume. Sound pools make one weighted draw; a weight of 3 is three times as likely as 1. There is no queue. Normal entrances do not overlap Sound Player, Video or Shoutout Clips.

## Connect other automation

The regular chat entrance is supplied. Keep its watcher and engine intact.

To test a specific saved person from another action, add **Core → Arguments → Set Argument**, name `login`, value the saved login, then **Core → Actions → Run Action → Walk Ons - Test** with **Run Action Immediately** enabled. This intentionally keeps normal eligibility unchanged. Attach a hotkey or a specific command trigger to your wrapper if desired.

For an explicit stream-start reset, create a separate wrapper with `login` set to `all`, followed by **Run Action → Walk Ons - Reset Session**. Connect it to your chosen going-live action or **Twitch → Channel → Stream Online** trigger. Choose one reset path so reconnecting or duplicate automation does not reset a session unexpectedly. Do not use **Walk Ons - Initialize** as an upgrade or migration shortcut.

Moderator compatibility commands are included:

| Command | Example |
| --- | --- |
| `!walkonadd` | `!walkonadd viewer sound sound-id` or `!walkonadd viewer soundpool sound-a:3 sound-b:1` |
| `!walkonlist` | Write configured assignments to the Streamer.bot log. |
| `!walkonremove` | `!walkonremove viewer` |
| `!walkonreset` | `!walkonreset viewer` or `!walkonreset all` |

Replace example names/IDs with your saved entries. The dock is easier for editing reusable pools and video titles. The imported commands are moderator-only; no channel-point or subscription triggers are created.

Streamer.bot references: [Set Argument](https://docs.streamer.bot/api/sub-actions/core/arguments/set-argument), [Run Action](https://docs.streamer.bot/api/sub-actions/core/actions/run-action), [Stream Online](https://docs.streamer.bot/api/triggers/twitch/channel/stream-online).

## General chat-to-media rules

Use **General chat-to-media rules** for behavior beyond a named entrance: anyone or selected Twitch logins, optional message conditions, and a registered sound, saved Sound Player pool or video. Birthday-related playback is one possible configuration; there is no birthday-specific module or automatic calendar rule.

Choose **New rule**, a name, audience, message policy and registered media. New rules start **paused**. Save explicitly, test the saved rule when appropriate, and enable it when ready. Conditions support any message, contains, equals or starts with text, with optional case sensitivity. Commands are ignored by default using the selected prefix. Anyone includes broadcaster and bot messages; internal messages are ignored.

| Message policy | Behavior |
| --- | --- |
| First qualifying message per person | Wait for a matching message, once per rule/person/session. |
| First ordinary message per person | Evaluate the condition on the first eligible message. A miss blocks that person for the rule until reset. A match remains eligible if playback is busy or a named entrance wins. |
| First qualifying message for this rule | One accepted playback for the entire rule/session, regardless of person. |
| Every qualifying message | Each distinct matching message may play when media is free. A message ID is required; duplicates never replay. |

Named entrances have priority when eligible. Otherwise the lowest rule priority number wins, with creation order resolving ties. Only one general rule plays per message. Lower-priority rules remain eligible for future messages. For first-ordinary rules that already qualified, a later ordinary message can retry skipped playback even if its text differs. Turning off Ignore commands makes commands eligible too.

A rule retains its identity and eligibility when edited. Creating another rule creates independent eligibility. **Reset** on a rule clears its first-message observations, used entries and unconfirmed claims; **Clear all rule eligibility** applies to general rules only. Both require confirmation. Named entrance resets remain separate. Startup resets ordinary eligibility as before but retains unconfirmed rule playback for inspection.

**Test** plays a saved rule even when paused, bypassing audience/message conditions. It asks for confirmation, respects busy players and never consumes eligibility. Settings saves, list/status refreshes and reconnects never play media. Sound pool selection happens once in Sound Player. Video rules require imported Video Player 2.5.0 or newer and use its existing guarded request/acceptance protocol.

Busy playback is skipped without queueing or consuming eligibility. A proven rejection leaves eligibility available for a new message. An uncertain outcome blocks further general-rule playback. **Check unconfirmed playback** rereads owner acknowledgements without sending playback or Stop. If it remains unknown, inspect actual output before explicitly resetting that rule. Recent event/test claims survive resets and restarts so an old message or test request does not replay automatically.

The editor preserves drafts when status changes. Stale rule saves are rejected; **Discard and reload** loads current settings. Old roster/behaviour editors cannot erase general rules. Existing private chat-media automations remain separate until their equivalent rules are reviewed and a migration is explicitly applied.

## Phone Deck

Add **Test saved entrance**, **Choose entrance to test**, **Stop walk-on sound**, **Reset all walk-on eligibility** or **Walk-on session status** in Phone Deck's editor.

Test selects an enabled saved person. Stop affects audio only; use Video's Stop card for video. Reset all requires confirmation. Commands show **Requested**, which does not guarantee playback. The native playback acceptance used for eligibility is checked separately. Sound Player also offers independent library/pool/volume cards. General rules add **Test saved chat-media rule**, a rule picker, **Clear chat-media rule eligibility**, **Check unconfirmed rule playback** and a rule status widget. Rule tests/resets require confirmation; existing named-entrance cards retain their identities and behavior. Private conditions and people lists are not projected to the phone. No cards are added automatically.

## Troubleshooting and upgrades

| Symptom | Check |
| --- | --- |
| No entrance | Correct login, Enabled, ordinary message, selected player installed/imported, saved selection and player visibility. |
| Person already used | Reset that person for another normal entrance, or use Test. |
| Media busy | Stop/wait for the active player. The viewer remains eligible. |
| Test accepted but silent | Check the player's overlay, volume and OBS output. After opening Sound's overlay, Stop and Test again. |
| Sounds or videos missing | Save that player's library first, then refresh Walk Ons. |
| Reset happened after restart | Initialize resets eligibility at startup; review any separate going-live/reset wiring too. |

Upgrading from bundled Walk Ons audio requires a backed-up, coordinated Sound Player migration and updated native actions. Preserve roster, eligibility, media, routing and phone data; do not import an old bundled sound engine while Sound Player owns playback. Package removal does not erase those saved globals, imported actions or private media.
