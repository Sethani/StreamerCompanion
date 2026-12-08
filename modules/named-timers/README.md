# Named Timers

## Outgoing chat

Requires Companion **1.9.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. This controls/asset update does not change native action code or require reimporting already-current actions.

Create labelled timers with optional green-card display, chat replies and language-reward integration. Add an ordinary timer with the moderator command, a compatible Streamer.bot caller or Phone Deck. Adding the same normalized name extends its active timer rather than creating another card.

## Set up

1. Connect Companion to Streamer.bot's local WebSocket server. Basic timer replies are included; optionally install/import [Bot Chat Routing](../chat-routing/README.md) for its delivery policy.
2. Install Named Timers from **Catalogue**. Back up Streamer.bot's existing timer actions/globals. Expand the module's **Installed** row and choose **Import into Streamer.bot…** to import the supplied action group. Stable action, command, checker schedule and publisher-queue IDs replace the generic implementation in place.
3. Run **Named Timers - Initialize** once after a fresh or required engine import to publish saved timers; it is also registered at Streamer.bot startup. Version 1.1 adds owned timer actions; import the updated group to use Ad Break Timer.
4. Choose **Open controls**, or select Named Timers in [Universal Dock](../universal-dock/README.md). **Refresh state** rereads public state; **Republish saved timers** republishes the saved timer globals without adding a timer.
5. Use the existing [Universal Overlay](../universal-overlay/README.md) OBS source. In [Overlay Visibility](../source-modules/README.md), allow Named Timers in the intended scenes. Refresh that source if needed after first installation; do not add a duplicate timer source.

Requires Companion 1.6.0 or newer. No separate module service is needed. The dock shows current timers; timer creation stays in the command/actions/phone controls.

## Add or extend a timer

As a moderator, use `!timer 600 hydration` to add ten minutes to hydration. Syntax is `!timer <seconds> <title>`; seconds must be a positive whole number. Ordinary creation prepares a chat acknowledgement, and configured expiry notifications can also send chat.

Names are normalized to lowercase; spaces become underscores and unsupported characters are removed. The overlay displays underscores as spaces. Choose distinct names after normalization to avoid extending another timer unintentionally.

For your own Streamer.bot caller, add **Core → Arguments → Set Argument** with `timerSeconds` set to a positive whole-second value and `timerTitle` set to the intended title, then **Core → Actions → Run Action**, choose **Timer_Add** and enable **Run Action Immediately**. Enter names without percent signs. Attach your chosen trigger to the caller rather than modifying the imported engine. Running it changes the real timer and can acknowledge it in chat.

Existing timers and inactive timer globals survive imports and package removal. The five-second checker clears every completed ordinary timer, but when several expire on one tick the established behavior prepares only the last expiry message for chat.

## Phone Deck

[Phone Deck](../phone-deck/README.md) optionally offers **Create or extend named timer** and **Named timer status**. Add the form/widget in its editor; no cards are created automatically. Enter a name and whole seconds from 1 to 604800.

Phone creation is quiet: it does not send a new acknowledgement in chat. Existing expiry notifications remain unchanged. Controls require the native engine's phoneDeckVersion 1 support; if unavailable after an old import, back up and import the current actions, then run Initialize. Version 1.1 retains the existing phone protocol.

Persisted request intents/results prevent duplicate additions after lost responses or restart. An uncertain result is not retried automatically; inspect the owner state before another request. Status shows the published active count and remaining-time summary at its last update.

## Queued language timers

German, French and Dutch timing uses the separate managed language queue. Phone creation cannot bypass that queue. When [Redeem Checklist](../redeem-checklist/README.md) handles language rewards, keep it as the single redemption router; it delegates timing to Named Timers.

The supplied language trigger adapter has no attached reward or timed trigger. Configure it only for separate automation you intend to own, and do not add a second trigger for a redemption already routed by Redeem Checklist.

## Troubleshooting and backup

If the dock is disconnected or waiting for actions, check Streamer.bot's WebSocket server and required imports. If a saved timer is absent, Refresh state or Republish saved timers, then check its expiry and scene rule. Do not create a duplicate just to refresh the display.

Back up Streamer.bot before engine updates, including active/inactive timer globals and managed language queues. Package updates preserve these; removing the package does not delete them. First-party code and design: Sethani, MIT.

## Timers owned by other modules

Ad Break Timer can publish a separate card through the owner API in version 1.1. Such cards expire quietly and keep an absolute end time. They never extend, overwrite or clear an ordinary timer with the same displayed name. Your existing overlay source and Phone Deck cards continue to work.

## Independent features (1.4.0)

Ordinary timer storage/deadlines, native commands, owned audience timers, display, Basic replies and language rewards have separate action requirements in Companion. Timers need no chat, language rewards, Dock or aggregate display to expire. Use the direct display or optionally Universal Overlay/Overlay Visibility. Language reward fulfilment belongs only to the selected language route.

The read-only settings page keeps displaying saved timers if an optional language/chat action is missing. Republish requires only its own Health/Engine actions and is disabled when those are missing, disabled or unverified. Capability polling does not create/extend/restart timers or send replies. This slice changes settings/metadata only; no native code or action identity change beyond earlier prepared updates.
