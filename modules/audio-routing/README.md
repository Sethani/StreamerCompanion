# Audio Routing

Choose which OBS audio sources reach the live stream and the VOD. Save a routing plan, apply it when ready, and switch game audio's VOD inclusion from the dock or Phone Deck.

Requires Companion **1.10.0 or newer**. Open settings directly from Companion; Universal Dock and Phone Deck are optional ways to access controls. Existing settings and native actions are preserved; this update needs no native reimport when the current actions are already installed.

## Set up

1. Connect Streamer.bot to OBS using its default OBS connection. Open **Help → Getting Started** in Companion for the shared setup.
2. Install Audio Routing from **Catalogue**. Expand its **Installed** row and choose **Import into Streamer.bot…** to import the eight supplied actions. Back up Streamer.bot before replacing imported actions.
3. Choose **Open controls**, or select **Audio Routing** in [Universal Dock](../universal-dock/README.md).
4. Press **Refresh** to read the available OBS sources. For each source you want managed, choose a classification below.
5. Review **Routing Plan** and **Game audio goes to VOD**. Press **Save** to store choices, or **Apply to OBS** to save and change OBS routing.

No additional service or audience browser source is needed. New installations start without managed sources; updates retain your saved mappings. Source names must match exactly, including case.

| Classification | Applied tracks |
| --- | --- |
| Unmanaged | Leaves the source's existing tracks alone |
| Live only | Track 1 |
| Live + VOD | Tracks 1 and 2 |
| Game toggle | Track 1, plus track 2 when Game audio goes to VOD is checked |

Applying a managed classification writes a complete six-track mask, turning tracks 3–6 off for that source. Check that this fits any separate recording tracks you use. The module preserves mute, volume, monitoring and OBS output profile settings; configure OBS's stream/VOD output tracks separately.

## Everyday use

**Save** stores the draft without changing OBS. **Apply to OBS** saves it and applies the managed plan to available eligible inputs. **Refresh** reads OBS; startup and reconnect handling do not apply routing.

The **Game audio goes to VOD** checkbox remains a draft until Save or Apply to OBS. The imported **Audio Routing - Toggle** action instead flips the saved preference and immediately applies the entire managed routing plan.

Missing sources remain under **Configured but unavailable**, retaining their classification for when they return. Unmanaged and unavailable sources are skipped during Apply.

## Phone Deck

[Phone Deck](../phone-deck/README.md) optionally provides **Toggle game audio VOD** and **Audio routing status**. Add them in the deck editor; no cards are created automatically. The toggle requires OBS to be available and uses the same saved routing plan as the dock. Check its completion status: partial application is reported as partial completion.

## Troubleshooting and backup

If Streamer.bot is disconnected, reconnect it before saving or applying. If OBS is unavailable, check Streamer.bot's default OBS connection and Refresh. After a timeout or partial result, inspect OBS and refresh before explicitly retrying; uncertain writes are not retried automatically.

Saved source mappings live in Streamer.bot and survive module removal. Keep them in your private Streamer.bot backup with your phone settings. Do not include private source mappings in shared exports.

First-party code: Sethani, MIT.


## Independent listener mix

For someone listening on another headset, use **Listener mix**. It sends only the selected sources to a specific playback device through Exeldro’s [Audio Monitor plugin](https://github.com/exeldro/obs-audio-monitor), independently of OBS’s normal monitoring device and stream/VOD track routing. Leave every microphone source unchecked to exclude your voice. New configurations start disabled with no sources selected.

1. Install Audio Monitor in OBS separately; this package does not download or bundle it. Import Audio Routing2.1.1 and run Initialize. Refresh only reads settings.
2. Select the listener playback device and the sources to hear (for example game and Discord). Playback devices are enumerated on the Windows machine running Streamer.bot, so this feature currently requires OBS on that same machine. A disconnected saved device remains visible as unavailable. The Windows default device is never substituted.
3. Choose the independent listener level, enable the mix, then **Save** to retain the draft without changing OBS, or **Apply listener mix** to save and change only the listener outputs. The original **Apply to OBS** and game VOD toggle continue to change only track routing.
4. To silence the listener mix, uncheck Enable and Apply listener mix, or use the optional Phone Deck **Toggle listener mix** card. **Listener mix status** shows the requested state and number of routed sources. Add cards manually; existing cards are preserved.

The listener level is separate from source faders; source mute is respected. It uses dedicated marked Audio Monitor filters named Companion - Listener mix. Other filters, stream/recording tracks, source mute/volume and normal monitor settings are preserved. Turning the mix off silences these owned filters; it does not delete them or turn their visibility switches off, because the plugin links that switch to source mute. Do not manually use the filter visibility switch as a listener-only mute.

Use an output device that OBS is not also capturing as desktop audio to avoid looping the mix back into itself or the stream. Applying rejects a detected capture of the chosen device (including a default-device capture). Headphones avoid room sound being picked up acoustically by your microphone; temporary speakers are suitable for a controlled listening test.

Missing devices silence existing owned outputs before reporting an error. Missing selected sources keep their selection and are reported as skipped. A same-named filter lacking this module’s ownership marker is never overwritten. A partial/unknown result must be inspected before explicitly retrying; reload, startup and reconnect never replay Apply.


Version2.1.1 corrects a live-tested Audio Monitor creation issue: linking a newly created enabled filter to an already-muted source could unmute that source. New filters are now created silent with mute linking off, aligned to the source mute state, then linked and verified before gaining listener volume. The listener controls require the corrected native import.

## Independent readiness (2.3.0)

Ordinary live/VOD track routing needs OBS and its own native actions. It does not need the Audio Monitor listener plugin or a listener playback device. Preferences can be edited/saved with OBS offline when Streamer.bot and the Save/Engine actions are available. The settings page checks Save, inventory, track Apply and listener Apply separately; missing/disabled/unverified listener imports cannot block a verified ordinary Apply. Companion 1.10 is required for this scoped browser dispatch.

Listener Apply additionally needs the current listener safety protocol, available plugin/filter inventory and, when enabling, the exact selected playback device. A disconnected saved device remains selected and no default is substituted. Turning the listener off stays available with the device missing when plugin/filter inventory and native actions are available, allowing existing owned outputs to be silenced. Missing plugin inventory is reported independently; it never disables track routing. Capability refresh preserves drafts and sends no apply operation.

This slice changes settings/metadata only; native filter ownership, track rules, source mute/volume/normal monitoring and Phone cards are unchanged. No additional Audio Routing native import is required beyond earlier prepared updates. Actual audible acceptance remains separate, and the previously parked Flames investigation is not reopened.
