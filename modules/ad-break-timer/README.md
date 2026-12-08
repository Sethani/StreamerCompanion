# Ad Break Timer

Universal Dock is optional. Open this module’s settings or controls directly from Companion. This package requires Companion **1.5.0 or newer**. Other feature-specific requirements below still apply. This controls/asset update does not change native action code or require reimporting already-current actions.

Optionally show **Ads remaining** as a green Named Timers card in Universal Overlay. Continue using Twitch Ads Manager or your existing scheduler. This module observes ad starts; it never requests commercials or changes the ad schedule.

## Set up

1. Install Named Timers 1.1 or newer and Ad Break Timer. Back up Streamer.bot, then import both supplied action groups. Existing Named Timers IDs replace their current versions; ordinary timers, language queues and commands are retained.
2. Run **Named Timers - Health**, then **Ad Break Timer - Initialize**. Startup also publishes their saved state.
3. Open Ad Break Timer controls in Companion or Universal Dock. Enable **Show a timer when Twitch confirms an ad break**, choose a card title and save. The fresh default is off. Saving does not run an ad or send chat.
4. Use the existing Universal Overlay source. Allow Named Timers in the relevant scenes in Overlay Visibility. Do not add another copy of the overlay source.
5. Use **Test display for 30 seconds** while off-stream. It works with automatic display off, expires quietly, and does not change that setting. **Clear display test** only clears the test; **Hide ad countdowns** also hides any current ad card.

## During an ad break

The supplied **Ad Break Timer - Ad Run** action listens to Streamer.bot’s Twitch Ad Run trigger. Its reported ad duration determines the absolute end time. Duplicate active notifications do not extend the card. Enabling the display during a known break shows only its remaining time. Disabling hides the card; other timers and the main Countdown are untouched.

This estimates channel ad time, rather than each viewer’s playback. Native notifications usually provide duration without a start timestamp, so timing begins when Streamer.bot receives the notification. A compatible caller may supply `startedAt` as an ISO UTC timestamp to account for delivery delay. No notification means no guessed timer; starting Streamer.bot midway through a break waits for the next notification.

## Phone Deck

Add **Show ad countdowns**, **Hide ad countdowns**, **Test ad countdown (30 seconds)** or **Ad countdown status** in Phone Deck’s editor. Existing cards and pages stay as they are. These controls never start ads. The test is unavailable until the new Named Timers owner protocol has been published.

## Recovery and backup

If unavailable, check the native imports and run Named Timers Health, then Ad Break Timer Health. If the card is missing, check Overlay Visibility and that an ad or test is still active. Check status after an unconfirmed request; requests are never retried automatically. Completed timers disappear without a chat message.

Back up Streamer.bot globals as well as actions. Imports and package removal do not erase saved settings. Hide the display before removing this module; an already published card otherwise expires at its original end time. First-party code and design: Sethani, MIT.

## Independent cleanup (1.2)

Companion1.10 checks Disable, Clear Preview, settings/status and ad input separately from Preview. Direct Disable is available without Configure. Missing Ad Run/Preview or unrelated input imports cannot block cleanup. The Named Timers package remains a genuine required owner.

Native cleanup now needs only Engine/Clear Owned Timer and verified owner state, not Set Owned Timer. Disabling persists the setting first. Missing or unconfirmed cleanup retains the display record and reports an error instead of claiming the card is gone. A durable clearAttempted claim prevents resending uncertain cleanup after restart. Inspect/clear the owned timer manually, then Check status to reconcile; a lost reply can also be resolved from confirmed owner state. Clear Preview does not update or clear a real ad break. Preview/showing still requires Engine/Set and the owned-timer protocol.

Import the updated Ad Break Timer native Engine after backing up current actions; package installation alone cannot activate this fix. Existing native IDs, ad deduplication/duration, main Countdown, other timers and Phone declarations/layouts are preserved. No commercial is requested by any of these controls.
