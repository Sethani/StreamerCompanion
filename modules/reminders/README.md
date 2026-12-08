# Reminders

## Independent controls

Reminders 1.3 requires Companion 1.10 or newer. The controls open directly in Companion; Universal Dock, Chat Routing, Live Chatbox, OBS and Phone Deck are optional. Existing private reminders can be read and filtered while Streamer.bot is connected even if action imports are incomplete. Each Load, Done, Restore and Delete control checks its own action plus the Reminders Engine. Missing chat commands or delivery adapters do not block those operations. A disconnected transport disables native changes while retaining the displayed backlog.

Basic and Routing reply readiness are separate from backlog management. The chat commands still need their own Streamer.bot triggers, account connection and selected delivery path. Phone cards retain their existing IDs and saved layouts; their native Engine scope permits quiet operations without the chat wrappers. This update changes controls and declarations only; no additional native import is needed when the preceding engine is already current.

After a mutation, the controls reread private state and check its revision and the selected item's resulting state before showing success. An unconfirmed change is not retried. Inspect the saved reminder before trying again. Polling reads only the named private reminder global; the shared SDK's initial state discovery is unchanged.

## Outgoing chat

Requires Companion **1.10.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.10.0 or newer**. Other feature-specific requirements below still apply. This controls/asset update does not change native action code or require reimporting already-current actions.

Keep private viewer reminder backlogs in Streamer.bot, with chat commands and a dock for reviewing and completing them. Reminders has no audience renderer or OBS source.

## Set up

1. Use Companion 1.10.0 or newer. Universal Dock and Bot Chat Routing are optional. Connect Streamer.bot's local WebSocket server.
2. Back up the Reminders actions, commands and both saved reminder globals: `portable.reminders.private` and `portable.reminders.state`.
3. Install Reminders from **Catalogue**. Expand its **Installed** row and choose **Import into Streamer.bot…** to import its ten actions and two commands. No separate service is installed.
4. Choose **Open controls**, or select Reminders in Universal Dock. On first setup, **Load/migrate saved reminders** initializes existing saved data without discarding its items/history. Initialize also runs at Streamer.bot startup. Existing current imports need no reimport/restart for this guide-only patch.

## Chat commands

| Command | Result |
| --- | --- |
| `!rem <message>` or `!reminder <message>` | Adds to the sender's backlog |
| `!rem @person <message>` | Adds to another person's backlog without disclosing their existing list |
| `!reminders` or `!remlist` | Lists only the requester's unresolved reminders through the selected Basic or Routing sender |

These commands can send chat replies. The default limits are **20 unresolved reminders per target** and **240 characters**; existing saved limits and unknown private fields are retained.

## Manage the dock

**Filter target** narrows the displayed backlog by Twitch name. **Refresh** rereads private saved state and performs no action. **Current limits** shows the saved limits.

Under Unresolved, **Done** marks an item completed and retains it in **Completed history**. **Restore** makes a completed item unresolved again. **Delete** permanently removes the selected reminder after confirmation. Review the target and text before changing an item; opening/refreshing the dock changes nothing.

## Phone Deck

[Phone Deck](../phone-deck/README.md) optionally provides **Add reminder**, **Complete unfinished reminder** and **Reminder backlog status**. Add the desired Input cards/widget in its editor; no cards are created automatically.

Configure **Added by** with your Twitch login on the Add card, then enter the message on the phone, optionally starting with @person. Phone additions are quiet and do not send a new chat reply. The completion picker exposes only unfinished items labelled with target/message; completed history, Restore and Delete stay in the local dock. Completed items remain in private history.

Phone controls require the native engine's phoneDeckVersion 1 support. If an old import leaves them unavailable, back up/import current actions and run Initialize. This guide patch changes no native action data. Operations serialize with persisted intents/results; unknown outcomes are not replayed automatically. Inspect the saved item before sending another request.

## Privacy, recovery and backup

If controls are waiting, check the native imports and Streamer.bot WebSocket server. If commands do not reply, check the selected chat delivery path and Streamer.bot's Twitch accounts. Use Load/migrate saved reminders for initialization, not to replace current data with an older export.

The public readiness broadcast contains no item array or reminder configuration. The private dock and narrowly scoped phone controls use local native state. Streamer.bot's unauthenticated loopback WebSocket can return persisted globals to trusted local clients; it is not an access-control boundary for backlog contents. The module does not log, bundle or send backlog contents to external storage.

Back up actions/commands and reminder globals before engine updates. Restore with the previous compatible module package if needed, with Streamer.bot closed while restoring profile files. Disable obsolete reminder overlay commands left by older installations; this module is dock-only.

First-party code: Sethani, MIT. No private reminder text, viewer data or credentials are bundled.
