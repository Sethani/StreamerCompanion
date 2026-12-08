# Redeem Checklist

Universal Dock is optional. Open controls directly from Companion **1.8.0 or newer**. Version **1.3.0 requires importing the updated native actions**; package installation alone does not update Streamer.bot.

Manage pending channel-point requests and personal items in a private operator checklist. Separate **Do on stream**, **Writing backlog** and **Recent resolutions** views keep the work visible without an audience overlay.

## Set up

1. Connect Streamer.bot's local WebSocket server and Twitch account. Ordinary checklist and personal/Wheel items do not need Named Timers or Universal Dock. Install and initialize [Named Timers](../named-timers/README.md) 1.3.0 or newer only for managed language timing.
2. Back up Streamer.bot's Redeems action group and persisted globals: `portable.redeems.state`, `managedRedeemRewardsJson`, `managedRedeemDockBacklogJson`, `managedLanguageRedemptionsJson` and `managedLanguageActive`.
3. Install Redeem Checklist from **Catalogue**. Expand its **Installed** row and choose **Import into Streamer.bot…** to import the supplied actions. Stable router/checker/resolver/queue identities replace the established implementation in place.
4. On a fresh or required engine import, run **Redeems - Initialize** to publish/migrate saved state; it also runs at Streamer.bot startup. Version 1.1.0 requires the updated native import, including Add Local and Resolve Item. Initialization preserves existing requests and history.
5. Choose **Open controls**, or select Redeem Checklist in Universal Dock. **Refresh** only rereads the saved checklist. No service, extra port or OBS source is needed.

## Compact view

For a smaller private dock, open `compact.html` beside the main checklist page (replace `index.html` in its controls URL). It shows the same live/writing queues and recent resolutions, without the personal-item form. Both views share the same native state and confirmation rules. Personal/Wheel items can only be completed; Twitch items retain Complete and Refund. A lost connection or missing/invalid state clears the rows and disables actions until a fresh read succeeds.

## Resolve a pending request

Review the reward, viewer and any input in Do on stream or Writing backlog. Choose **Complete** when fulfilled, or **Refund** to return its points. Review the confirmation dialog and select Complete or Refund points; Cancel leaves it unchanged.

These are real Twitch operations. Opening, refreshing or reading the checklist performs no resolution. After dispatch, check whether the entry moved into Recent resolutions or remains pending with an error; a request message alone does not prove Twitch accepted the change. Rejected updates remain pending. For a lost response or unknown result, inspect state before explicitly retrying.

Pending/resolved entries are deduplicated by redemption ID. History is capped at 50 items, with the dock showing its recent portion. Keep that private history out of shared exports.

## Reward routing and your own adapter

The imported **Redeems - Route Managed Redemption** is the single wildcard reward router. It uses the saved managed reward map; this dock is not a reward-mapping editor. Checklist rewards enter the private state. Language rewards delegate to **Named Timers - Queue Language**, while the five-second **Redeems - Check Timers and Retry** delegates language completion and migrates legacy backlog.

Keep one enabled router/checker. Do not add a second trigger for a reward already handled there.

For a separate channel-point integration you intend to own, duplicate the triggerless **Redeems - Trigger Adapter**, rename the copy, set its **rewardTitle** and **category** arguments (live or writing), and attach the intended redemption trigger that supplies the actual redemption/reward/viewer arguments. Keep its call to **Redeems - Add**. A generic trigger without those redemption identifiers cannot resolve a real Twitch redemption. Do not enable overlapping wildcard/custom routes for the same reward.

## Phone Deck

[Phone Deck](../phone-deck/README.md) optionally provides **Complete pending redemption**, **Refund pending redemption** and **Redeem backlog status**. Add Input cards/widget in its editor; no cards appear automatically. Select the exact reward/viewer entry and confirm before dispatch. Only currently pending IDs are accepted.

The phone projection excludes reward IDs, viewer-entered text and history. Native Twitch ownership preserves history/language routing. Persisted request intents/results and serialized operations protect against competing resolutions and duplicate replay. Rejections report failure; thrown responses or failed persistence may remain unknown and are not automatically retried.

Old native engines lacking phoneDeckVersion 1 leave these controls unavailable. Back up/import the current actions and run Initialize only if that engine upgrade is actually needed. This guide patch alone requires no native reimport. No phone history deletion, reward creation or second language queue is offered.

## Troubleshooting and backup

If the dock is disconnected/waiting, check Streamer.bot's WebSocket server and required imports. For missing requests, check the saved reward map and enabled single router; avoid adding a duplicate trigger to diagnose it. For resolution failures, check Twitch account permissions and the entry's saved error/status before another operation.

Imports retain current pending/history/language state. Keep the private Streamer.bot backup made before an engine change; restore profile files only while Streamer.bot is closed. First-party code and design: Sethani, MIT.

## Personal items and Wheel results

Use **Add personal item** for a title, optional details/context and live/writing category. Personal and Wheel rows are labelled separately from Twitch redemptions. Complete them locally; they have no Refund button and never fulfil/cancel a Twitch reward. Existing untyped records remain Twitch records; missing platform IDs are not reinterpreted as personal items.

Optional Wheel 2.2.0 integration is enabled per saved profile, off by default. Each actual spin adds its selected result once with profile/user context. Separate spins with equal labels are separate items. Wheel Preview spin explicitly opts out. Setup/status/refresh never create items. If delivery is unconfirmed, Wheel retains the exact spin/result for an explicit retry, without rolling again.

Phone Deck adds **Add personal checklist item**, **Complete personal checklist item** and personal status. Existing Twitch completion/refund cards keep their native identities and resource paths; those selectors contain only Twitch items. Personal completion uses a separate selector and confirmation. No cards are added automatically.

For another native caller use **Redeems - Add Local**, immediately, with a unique GUID `requestId`, `title` (up to 200 characters), optional `details` (1,000), `target` (100), and `category` (`live` or `writing`). Reuse an ID only for the exact same operation. Wheel callers also supply `localKind=wheel`, GUID `sourceEventId` and `wheelProfile`. The matching `phoneDeckResults[requestId]` contains status and itemId; do not treat queue acknowledgement as completion.

Recent history remains capped at 50. Personal/spin identity fingerprints are retained separately within the saved checklist state, including after history is trimmed, up to 10,000 identities. Reaching that bound rejects new items instead of silently forgetting deduplication. Back up the full persisted global before imports/rollback; do not share private item/history state as public exports. Invalid/corrupt saved checklist state fails closed.

This is a local candidate pending operator acceptance; automated fixtures use synthetic state and Twitch sinks.


The former Writing backlog is labelled **Long-term backlog** in both views and the Phone Deck personal-item form. Existing backlog items remain in place: the internal `writing` category value is retained for compatibility with saved data and native callers.

The retry tick always migrates checklist backlog. It calls Named Timers only when a language queue exists and a compatible initialized timer state is present. Missing timers retain queued language rewards; new language rewards are left uncompleted/unrefunded with a native log warning. Import/initialize Named Timers, inspect the redemption, and handle it deliberately. No replacement timer or automatic reward refund is created. A rejected/unknown timer call has no alternate handler. Checklist controls show language-timer availability separately.

Companion 1.8 checks declared native actions per feature, including disabled or unverified imports. These checks never run actions and do not confirm rendering or audible output. Runtime owners still validate each requested operation.
