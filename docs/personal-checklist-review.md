# Personal checklist and Wheel integration candidate

Local candidate updated November 22, 2026: Redeem Checklist 1.1.1 (UI update; native engine 1.1.0) and Wheel 2.2.0. Source is on `feature/personal-checklist`; not committed, pushed or released.

## Result

The existing checklist accepts personal items with a title, optional details/context and live/writing category. Explicit `sourceKind` and namespaced identities distinguish local/Wheel items from Twitch records. Local completion never fulfils/cancels Twitch rewards. Refund is absent on local rows, local IDs are excluded from phone Twitch resources, and the native resolver rejects local refunds. Existing untyped records retain Twitch semantics and invalid/missing platform identity fails closed.

Wheel's optional per-profile integration defaults off. Actual spins capture an exact spin ID and frozen selected result/category/context, persist unknown delivery intent, then immediately call the local-item owner. Separate equal results remain separate items; duplicate delivery/recovery uses the same item identity. Preview spins explicitly opt out. Initialize, Configure, Clear and reading controls do not add/retry items. Explicit retry never rolls again. Retained Wheel delivery status is capped at 256 entries; personal identity fingerprints survive the 50-row recent-history limit up to a documented 10,000-identity bound, then fail without eviction.

Phone Deck adds personal create/confirmed completion/status and Wheel retry/status. Existing card revisions, native IDs and resource paths are preserved; Twitch selectors remain separate from personal selectors. No cards, triggers or external effects are created automatically.

## Evidence

- Full local source suite and native-engine entry point passed. Final focused native tests also cover request-ID casing/conflicts, preview opt-out, duplicate/concurrent creation, zero Twitch calls for local operations, history trimming, failed/unknown saves, missing owner, post-create receipt loss and explicit same-spin recovery.
- Both native sources compile against the installed Streamer.bot interface. This is separate from actual imports/runtime acceptance.
- Real hidden checklist browser controls passed local creation, escaped text, absent local Refund, confirmed local/Twitch resolution and inert reading. Wheel browser passed saved opt-in/category, preview suppression and retained-result retry without a new spin.
- Real Phone Deck provider fixture passed create/dedup, confirmed personal completion, rejection of local IDs in refund resources, length/required validation, old-import guards and no details/history projection. Existing Twitch Phone Deck guarantees passed separately. Coverage is 31 packages, 27 providers and 96 visible controls.
- Deterministic build and gated user/developer guide packaging checks passed after final guide updates.

## Installed state and next step

Both native imports were confirmed and verified November22. Idle initialization preserved all19 existing history records,0 pending and2 Wheel profiles/presentation settings; all profile integrations remain off. All5 new Phone Deck controls are available.

The UI-only Redeem Checklist1.1.1 update adds compact.html, sharing the full dock logic without its add form. Cross-view creation/completion, absent local Refund, missing-state clearing, older-revision rejection and reconnect without dispatch passed in synthetic hidden browsers. Both actual installed views passed a read-only check with matching counts. The existing private 7474 compact entry redirects to this page; no OBS dock URL change or native reimport was needed. Exact installed package checks passed; native actions, state and Wheel profiles remain unchanged. Private backups/receipts are retained under output/personal-checklist-compact in the integration checkout.

Next operator check: reload the small dock, add one personal test item in the full dock, confirm it appears in both without Refund, then complete it in the compact view and confirm both clear it. Choose Wheel profiles explicitly before enabling integration. Existing Twitch records must not be used as test data. Real personal/Wheel/Phone Deck operator acceptance and publication remain open. No host rebuild or new OBS source is required.


## Latest update — November22: per-result destinations

Supersedes installed-version/next-step details above: Redeem Checklist1.1.2 / Wheel2.3.0 installed, Wheel native import pending. Operator accepted compact dock visuals. Long-term backlog replaces Writing backlog in UI and Phone Deck without changing saved category IDs. Each Wheel result now has inherit/live/writing/none destination; profile toggle remains master switch, previews add nothing and retries keep original destination. Updated editor rejects saves until native entryChecklistProtocol1 is present. Existing checklistProtocol1/Phone Deck card identities and revisions remain unchanged. Full source/native tests, installed-interface compilation, hidden Wheel/checklist browsers and Phone Deck fixtures passed; native profiles/state and protected settings/cards preserved on API installation. No real spin/item/Twitch operation sent. Import Wheel2.3.0 only, then verify/initialize before configuring the operator’s chosen per-result routes. Publication remains open.


Wheel2.3.0 import subsequently confirmed and verified November22. Idle initialization preserved2 profiles/all18 results, all saved settings and retained delivery records; only new default-inherit destination fields/version changed. Checklist0 pending/all21 history records unchanged. Both native protocols verified; editor saves are now supported. No profile enabled or spin/item created by verification. Operator can now configure each result’s destination, enable intended profiles and Save before deliberate integration acceptance. Receipt: private output/per-result-checklist/native-import.


November22 real self-care acceptance: operator recovered broadcaster EventSub via re-login and reports Fixed. Native log verified authenticated broadcaster connection and subsequent real !selfcare dispatch. Read-only state verified self-care spin, matching completed checklist delivery and live-category item already in resolved history. No agent command/spin/resolution sent. Phone Deck-specific human operation and other result routes remain unverified; feature remains unpublished.
