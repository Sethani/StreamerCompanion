# Named Raffles

## Outgoing chat

Requires Companion **1.9.0 or newer** for delivery settings. Basic Twitch messages and threaded replies work through module-owned Streamer.bot actions without Chat Routing or Live Chatbox. Open **Chat delivery** from this module’s links in Companion Installed (or **Outgoing chat settings** in its controls where available). Load settings, choose **Basic Twitch messages** or **Chat Routing**, then Save. Status and saving send no chat.

On first use, a complete existing Chat Routing import is kept; otherwise Basic is selected. That initial choice is saved before sending, so installing/removing Routing later does not silently change it. Explicit Routing with missing or partial imports reports unavailable. Unknown/rejected sends and failed acknowledgements never trigger another delivery path. Basic uses Streamer.bot’s bot account with broadcaster fallback; Routing retains its existing native account/reply preferences. This only concerns outgoing text: commands/triggers, permissions and cooldowns remain in Streamer.bot.

This version adds module-owned send/basic actions and updates callers. Back up and import the current actions before using the new behavior; installation alone does not update native code. Existing counts, rounds, winners, reminders, timers, Wheel profiles and Phone Deck cards are preserved. No automatic messages or configuration tests are sent on import.

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.9.0 or newer**. Other feature-specific requirements below still apply. Version 1.4.0 strengthens the native timer-display preflight; import updated Raffles actions before using it.

Save reusable named raffles, collect one entry submission per Twitch account and draw one winner at a time. Each raffle has an independent round, so several raffles can run together. Anyone except the connected bot may enter; internal messages are ignored. Further draws in the same round exclude previous winners. A new round starts fresh.

## Set up

Install Named Raffles. Back up Streamer.bot and inspect existing commands for an exact `!join` conflict, then import the supplied actions and command. The older `!joinraffle` command is separate and is not changed by this module. Run **Raffles - Initialize**, then open Named Raffles under **Activities**.

No raffle is created or opened by installation, startup or status. Announcements and auto draw start off. Save a display name and a unique lowercase entry key, for example `Friday prize` with key `friday`. Saving sends nothing. Command aliases, permissions and cooldowns stay editable in Streamer.bot’s Commands tab.

## Manual rounds

Choose a saved raffle and **Open new round**. Viewers enter with `!join friday`; repeat entries from the same Twitch user ID do not add chances. Renaming an account does not create another entry. Entries are accepted only while that exact round is open, before its deadline if one exists.

**Close entries** freezes the participant list. **Draw next winner** asks for confirmation, closes entries if needed and chooses a remaining person using the system cryptographic random generator. With all role weights at 1, everyone has equal odds; configured role weights give that person the corresponding number of chances. Further draws exclude prior winners until no entrants remain. **Review entrants** explicitly displays their entry-time names locally; the dock also shows current counts and winners. Phone Deck receives counts and raffle labels, not the entrant list or winner identities.

**Cancel round** keeps its entries and winners but prevents further draws. You can then open a fresh round. **Delete saved raffle** removes that configuration and its history after confirmation; active rounds must be closed or cancelled first. Changes to saved settings apply to the next round; the current round keeps its frozen settings. Opening another round keeps up to 20 previous-round summaries, without retaining their full entrant lists.

## Timed entry and auto draw

Set an entry window from 1 to 86400 seconds. Leave **Draw automatically** off to close entries at the deadline and draw manually. Enable it explicitly to draw one winner at the deadline. Empty rounds simply close without selecting a winner. Timed rounds require the supplied **Named Raffles deadlines** checker, repeating every two seconds with Lines 0. **Enable deadline checker** explicitly enables that timer; Check status refreshes its observed heartbeat. A timed round refuses to open if no recent checker tick has been observed.

Optional **Named Timers** 1.1 or newer can show the round’s countdown in your existing Universal Overlay. Allow Named Timers in the intended scenes through Overlay Visibility. No extra audience source is needed. The display uses its own absolute-end owner/run identity and cannot extend or clear ordinary timers, language timers or the ad countdown. Timed closure works without the display module when display is off.

The native deadline checker owns closure and drawing; a visual timer disappearing does not trigger a draw. Cancelling or replacing a round cannot make an old deadline draw from its replacement. Restart preserves the absolute deadline. If it already passed at startup, or the checker has a gap/lateness longer than ten seconds, the round closes and auto draw is skipped. Inspect it and draw manually; missed draws never replay automatically.

## Announcements and recovery

Optional announcements cover opening and winners through your saved Basic Twitch or Chat Routing choice. Templates support `{name}`, `{key}`, `{entries}` and `{winner}`. If you rename the native entry command, update its opening message accordingly. Entry confirmations and duplicate warnings are controlled separately by **Confirm entries and warn about repeat attempts** and default on. There is no reward/point action. Native command cooldowns still apply.

Entries, draws and announcement claims are saved before external effects. If an opening’s timer handoff is unconfirmed, it accepts no entries; use Close or Cancel to resolve it. A saved winner stays selected even if chat delivery fails. Inspect the winner and warning rather than drawing again to resend a message. No automatic resend is attempted.

## Phone Deck

Add Open, Close, Draw, Cancel forms and the status widget in its editor. Select the current raffle round in each form. Open, Draw and Cancel require confirmation. A selection from a previous round becomes stale after a new round opens; select the new round before acting. Existing cards and pages are unchanged. No cards are added automatically.

## Limits and backup

Up to 32 saved raffles across connected broadcaster accounts, 10000 entrants per round, 20 previous-round summaries per raffle and 128 recent operator results are retained. The latest 4096 entry-message IDs per saved raffle suppress cross-round replays; much older replays cannot be recognized forever. Do not reuse old operation request IDs. New entry methods or winner policies are not inferred automatically.

Histories are separate per broadcaster. Back up native actions, commands, timers, `namedRaffles.private.v1` and the Named Timers owner state before updates. Private raffle data contains Twitch IDs, entry-time names, captured entry weights and saved results; keep it out of public exports. Removing the package does not erase it. Corrupt or unsupported state is not silently replaced. First-party code and design: Sethani, MIT.

## Entry replies and role weights (1.1)

Successful entry commands reply with the raffle name and number of entries. Another command from the same person says they are already entered and cannot enter twice; it adds no chances. These replies work even when opening/winner announcements are off. A replay of the same message ID never resends the reply, including after an unconfirmed chat response. Closed or expired rounds still reject entry.

VIP, subscriber and moderator entries are optional whole-number settings from 1 to 100. Everyone else gets 1. All start at 1, so the upgrade leaves existing odds unchanged. The highest matching role wins: VIP 2 and subscriber 3 gives a VIP subscriber 3 entries, not 5. Role flags come from the Twitch entry command. The number is fixed on first entry; repeated commands or subsequent role changes do not increase it. Further draws remove all chances belonging to a previous winner. Review shows each person’s captured number, and the dock separates people from total weighted entries. Save weight changes while closed; they apply to the next round.

Version 1.1 uses private schema 2 so old engines cannot silently ignore weighted entries. Existing entrants, winners and deadlines are retained; pre-upgrade entries keep one chance and entry replies become available by default. Back up before import. Rolling back requires the paired pre-upgrade state as well as the old module/actions. Existing Phone Deck declarations and card revisions are unchanged.

## Independent readiness (1.4.0)

Manual rounds, entry handling, timed deadlines, Basic replies and optional Named Timers display have separate readiness. A timed Open needs both a fresh native checker heartbeat and verified checker actions. No-display timed closure/auto-draw needs no Named Timers package or actions. Named Timers is required only when Show timer is saved on. Opening then checks its installed action contract in Companion, plus native Engine/Set/Clear presence and initialized owner schema/protocol, before creating an opening intent.

Close/cancel/draw remain recovery paths. Timer cleanup checks Engine/Clear and can proceed even if Set has disappeared; failed/unknown cleanup preserves the saved round and reports the issue. No alternate timer owner, replay or automatic retry is added. Saving unavailable optional choices remains allowed; warnings preserve drafts. Existing Phone controls/round tokens and operator-tested weights/auto-draw behaviour are unchanged.
