# Stream Check-in

## Outgoing chat

Requires Companion **1.9.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. This controls/asset update does not change native action code or require reimporting already-current actions.

Count each person once per stream, with cumulative totals across streams. A command, optional first ordinary chat message and one selected channel-point reward share the same counter. Midnight never starts another round; two broadcasts on the same day can count separately.

## Set up

Install Stream Check-in, then back up and import its native actions. The package retains the original daily-checkin identity and stable existing action/command IDs when upgrading. Run Daily Check-in - Health after import to publish state and refresh available rewards. Fresh installations start paused.

Open the controls under People. Enable check-in, choose the entry methods and save. The supplied command is !checkin; aliases, permissions and cooldowns remain editable in Streamer.bot’s Commands tab. First-chat mode skips empty messages and messages beginning with !. Connected bot and internal messages are ignored; broadcaster accounts may check in.

## One round per stream

The supplied Stream Online adapter opens a new round using Twitch’s actual stream-start timestamp. A repeated or older notification does not open another round. Restarting Companion or Streamer.bot keeps the same round and counted people. No stream round is guessed from the calendar, startup or a check-in itself.

If setup missed the current stream’s Online notification, or you want to test while offline, use Start new stream round and confirm. This only opens a counter round; it never starts a broadcast or clears cumulative totals. Each explicit new round lets people check in again. The selected round remains until a newer Online event or another explicit round; there is no offline closing/reset trigger. Before a first round exists, entries do nothing.

## Optional redeem

Use Check status / refresh rewards to read existing reward definitions, then select an optional channel-point reward and save. Command and redeem may both be enabled. If someone checked in through either method already, a new redeem replies without increasing their total. A retained duplicate redemption event sends nothing again.

Selection never creates, enables, edits, fulfills or refunds a reward. Twitch cost, limits, skip-queue/fulfillment behavior and existing reward automations stay as configured. Avoid assigning the same reward to unrelated managed checklist routes unless you intend both behaviors. Repeated redeems can still spend points according to those reward settings; this module does not refund them.

## Wording and Phone Deck

Use {user} and {streams} in the chat template. The old {days} placeholder remains an alias for compatibility, but means the same cumulative check-in total. First-chat repeats are silent; new command/redeem invocations report that this stream was already counted. Disable chat replies to count quietly. The sample preview sends nothing and adds no count.

Phone Deck provides Enable, Pause, totals and a confirmed New stream round control. Existing card IDs/layout remain; reviewed upgrades can refresh their contribution references for corrected labels. Status projects aggregate counts, not viewer lists, IDs or histories.

## Upgrade and backup

The corrected native schema2 preserves existing calendar-version totals as a legacy baseline. It retains the old date ranges separately and does not guess which dates represented streams. Future check-ins use separate stream-round ranges. For example, an existing total1 remains1 and becomes2 after the next counted stream. Existing First counters remain independent and untouched.

Back up native actions/commands and dailyCheckin.private.v1 before upgrade or rollback. Schema1 code cannot read schema2; a rollback needs the matching pre-upgrade state backup while stopped. Private state contains Twitch IDs, cumulative totals, compact stream ranges and latest32 entry event IDs per person; keep it out of public exports. Account histories stay separate per broadcaster. No viewer names or chat text are retained. Up to50,000 people per broadcaster; capacity rejects new people without evicting history.

Persisted counts precede chat dispatch. Unknown chat outcomes never resend automatically. Retained event IDs suppress cross-round replays within the latest32 entries per person; very old replays cannot be identified forever. Corrupt/unsupported data is not replaced with defaults. No reset-total button, streak or automatic First/archive migration exists. Removing the package does not erase history. First-party code: Sethani, MIT.

## Independent input readiness (1.4.0)

The settings page reports only the selected command, first-chat and optional reward inputs, automatic stream tracking and selected chat delivery. Missing/disabled/unverified optional input actions do not block saving other choices. A missing reward inventory retains the saved reward ID and does not disable command/first-chat counting. Basic replies need no Chat Routing. Known Routing choice is checked separately; unobserved delivery is not assumed Basic. Capability polling sends no check-in/chat, resets no round and preserves newer drafts. This slice changes settings/metadata only; no additional native change beyond earlier Basic delivery updates.

## Bot exclusions (1.5)

Import the updated native actions to activate the bot fix; installing the package alone does not replace Streamer.bot code. Check-in ignores the connected bot account, internal/bot flags (true or 1), and known bot logins including pokemoncommunitygame, pokemoncommunitycenter, Nightbot, StreamElements and other common service bots. These accounts receive no count or reply through chat, command or reward check-in. Existing historical counts are retained.

Additional ignored bot accounts accepts Twitch logins separated by spaces or commas, case-insensitively, with optional @ prefixes. Keep it updated for other bots: Twitch messages do not reliably identify every bot account. The field stays disabled with an old native import; other supported settings remain usable. Legacy settings saves retain an existing exclusion list.

## Independent Pause and New Stream (1.6)

Pause check-in is available directly in Companion and through the existing Phone card. It uses only the native Disable wrapper plus Engine; missing command, first-chat, reward, chat-delivery, Enable or Configure imports do not block it. Pausing keeps the current round and all cumulative totals. Use the existing enabled setting to resume.

New Stream uses only its own wrapper plus Engine and retains its explicit confirmation. It permits another check-in in a new round without starting a broadcast or clearing cumulative totals. Missing inputs or chat delivery do not block this administrative operation. Both controls refresh action readiness before dispatch; disabled/unverified imports block only the dependent operation. Existing request-ID acknowledgements and no automatic retry behavior remain. Unsaved settings are retained.

Requires Companion1.10. This slice changes controls/metadata only; it needs no additional native import when the preceding current Check-in actions are already imported. The earlier bot-exclusion fix still needs its updated native Engine if it has not yet been imported. Existing Phone cards/layouts/IDs are unchanged.
