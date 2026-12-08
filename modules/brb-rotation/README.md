# BRB Rotation

Universal Dock is optional. Open controls directly from Companion **1.9.0 or newer**. Version **1.3.0 requires importing the updated native actions**; package installation alone does not update Streamer.bot.

Play a promotional mix until you return. Find **BRB Rotation** under **Media**. This controls existing Video Player and Shoutout Clips renderers; it adds no source, service, chat message or Twitch advertising call.

## Setup

1. Install BRB Rotation. Install Video Player 2.7.0 or newer only for selected videos; Shoutout Clips 2.4.0 or newer for followed clips; Self Clip Shoutouts plus Shoutout Clips for self clips. A source with zero percent needs none of its modules. Back up native actions and persisted globals before imports.
2. Import **BRB Rotation** and the current native actions for the sources you selected. Initialize those players before starting. Package installation alone cannot update native code.
3. Inspect existing commands before importing: BRB adds broadcaster/moderator `!brb` and `!back` commands. Resolve any existing command using those words rather than allowing two handlers. Imports may leave the timer disabled. In **Services → Timers**, enable **BRB rotation tick** with **Repeat** checked, **Interval 2 seconds** and **Lines 0**; it is inert while stopped. Initialize Video Player and BRB while playback is idle.
4. Register your local videos in Video Player. In BRB Rotation choose the videos to include and save whole-number source percentages totaling 100. Zero disables a source. The initial 34/33/33 mix is editable, with no videos selected.
5. Refresh your own clips in Self Clip Shoutouts. Use **Refresh followed clips** here for the other-channel pool. This reads Auto Shoutouts' `autoShoutoutFollowedLogins` and honors `autoShoutoutExcludedLogins`; manual additions and first-chat suppression are not used or changed. No second follow list or credentials are created. The current follow/exclusion lists are checked again before selecting a cached channel.
6. Followed refresh visits one channel per timer tick, caching up to 20 clips per channel. The limit is 2,000 followed channels. It does not claim a complete all-time clip catalogue. A failed/cancelled refresh retains the previous cache. Stop cancels refresh. Empty followed lists clear the cache on explicit refresh.
7. Keep your existing Universal Overlay available and allow both Video Player and Shoutout Clips in Overlay Visibility on any scene where you want to show media. BRB does not change Overlay Visibility. You can optionally select a BRB scene in its controls.

## Start and return

Use **Start BRB**, `!brb`, or Phone Deck's **Start BRB rotation**. Start arms a session; the timer performs selections. **Stop / Back**, `!back`, or **Stop BRB rotation** stops it. **Toggle BRB rotation** switches the same shared state. Repeated Start while running and Stop while stopped are harmless. Only the broadcaster or a moderator may use chat commands; authenticated controls use the same owner.

The session continues across scene changes, with no fixed end time. Leaving your BRB scene does not stop it. Restarting Streamer.bot or reinitializing BRB stops the rotation; it does not silently resume. After an interrupted session, use Stop to resolve and clear saved ownership before a fresh Start.

Percentages count selections, not seconds. Smooth weighted selection keeps proportions close over short runs; tie order is random. With all sources available, a 50/30/20 mix gives five video, three followed-channel and two self-clip selections per ten items. Unavailable sources are omitted and their weights redistributed among eligible sources. If none are eligible the session stops. A followed-channel selection first chooses a channel uniformly, then a cached clip; these clips may repeat. Self clips always use the existing Self Clip Shoutouts cycle/history.

## Playback and recovery

The players retain their saved presentation, mute and volume settings. Videos do not loop. Video playback is capped at ten minutes per item to avoid a stalled session; clips use the existing player's duration limit. Player acceptance counts are separate from cleared/failed counts and do not prove remote loading, completion or audible OBS output. Keep the overlay renderer available; otherwise a video may reach the timeout without playing.

BRB waits while another player is busy. A newer manual request taking over its player ends the session without stopping the newer media. Stop targets only the saved playback start identity. It does not reclaim unrelated players, stop music, or resume interrupted manual media. Optional scene return follows the safeguards below.

An intent is saved before dispatch. Unknown acceptance stops the rotation without automatic retry. Stop reconciles known acceptance and sends a guarded Stop. If it remains unknown, inspect both players before explicitly confirming **Clear unconfirmed ownership**. Clear sends neither playback nor Stop; it cannot prove whether the request played. Start remains blocked until ownership is resolved/cleared. Retained request IDs are deduplicated within bounded ledgers, not forever.

Phone Deck discovers Start, Stop, Toggle, refresh, recovery and status controls. Add cards explicitly in its editor. No existing cards, pairing or TLS settings are changed. The saved mix is configured in the module controls and shared by every caller.

## Backup and status

Back up Streamer.bot's native actions, commands, timers and persisted globals, including `brb.private.state`, before imports or rollback. Private state contains followed clip caches, mix, ownership and bounded operation results. The public status excludes cached clip lists and media paths. Keep private globals out of public exports. Removing the package does not erase native history.

Experimental module. Automated fixtures use synthetic media; verify commands, Phone Deck and visual/audio behavior in your own setup before using it live. First-party code: Sethani, MIT.

Timing update in 1.0.1 requires Shoutout Clips 2.4.0 and Self Clips 1.0.1 to avoid black waits caused by fractional milliseconds or missing self-clip duration metadata. Update/import those two owners, initialize the idle player and refresh own clips. The BRB native action code is unchanged; this package only tightens the dependencies.

## Optional BRB scene (1.1)

Import the updated BRB actions, open its controls and choose **Refresh OBS scenes**. While stopped, select a scene under **Optional BRB scene**, then save. Leave **Do not switch scenes** selected to retain manual scene control. Saving and refreshing never change the OBS scene. The same choice applies to !brb/!back, Start/Stop/Toggle and existing Phone Deck cards.

Start captures the current program scene once and switches using your normal OBS transition. Repeating Start preserves that return target. Starting while already on the BRB scene leaves no return target. Stop / Back stops the rotation and returns only if OBS is still on the scene BRB selected, in the same scene collection. A manual scene change takes priority; a removed return scene is left alone. Renamed scenes are recognized by UUID when OBS supplies one.

Disconnected or unconfirmed scene changes stop the operation without automatic retries. Check OBS and use Stop / Back to resolve a pending return before starting again. If a return remains uncertain while OBS is still on BRB, switch manually to the scene you want, then use Stop / Back to clear it. Restart and Health never automatically switch scenes. A failed media Stop still attempts the guarded scene return; inspect any remaining playback error.

Source requirements are checked at Start and before the next selection. A missing selected source stops the rotation rather than silently reallocating its percentage. Missing zero-percent sources do not block Start. Busy-player, durable-request, guarded Stop and uncertain-outcome rules remain in force. Stop and recovery stay available.

Auto Shoutouts is an optional integration that owns the followed/excluded list used by followed clips. Refresh that list there before refreshing BRB clips. Existing imported list globals remain compatible; BRB does not create a second follow-list owner. No list means an empty followed pool. The module is unnecessary for video-only or self-only mixes.

Companion 1.8 checks declared native actions per feature, including disabled or unverified imports. These checks never run actions and do not confirm rendering or audible output. Runtime owners still validate each requested operation.

This candidate requires the new exclusive-renderer player imports (Video 2.7 / Shoutout Clips 2.4 as selected). Import the updated caller actions too. Missing renderer protocol is rejected before dispatch. Keep the intended source open before starting; recovering a closed/reconnected source requires Stop/Back and a fresh request, without repeating an uncertain intent. Existing histories and counts are preserved.

## Independent recovery (1.6)

Import the updated BRB native actions after backing up the existing ones. Installing the module alone cannot activate native Stop safeguards. Companion 1.10 or newer provides per-operation readiness; existing Phone cards and layouts are unchanged.

Stop/Back, confirmed Clear Pending, settings and scene inventory each require only their own BRB wrapper plus Engine. Missing Start/Tick or unrelated media imports do not block those operations. Starting still requires each selected source; native preflight also checks the actual owner actions rather than trusting old protocol snapshots. Unselected sources are optional.

Stop first persists inactive scheduling, then checks only its saved player and exact start identity. A missing helper, missing/corrupt owner state or an unconfirmed Stop retains ownership and reports the problem. A durable stopAttempted claim prevents resending that player Stop, including after a restart. A lost action reply can still be resolved by confirmed owner state; a finished or replaced request needs no Stop dispatch. A replacement is never stopped.

If player Stop remains unconfirmed, inspect and stop that player directly, then use Stop/Back to reconcile. Restoring a missing helper allows an explicit Stop if no attempt was dispatched. Clear Pending retains its existing stopped-session and explicit confirmation requirements; it does not clear an accepted but uncertain Stop or claim media has stopped. Scene return remains separately guarded by the saved collection/current scene and previous return-attempt state; it can succeed while media cleanup still needs attention. Inspect both statuses before resuming. No uncertain effect is automatically replayed.
