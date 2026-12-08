# wheel developer notes

## Testing

Automated tests use synthetic profiles and an isolated Streamer.bot endpoint. They cover stable action identities, schema migration, configuration preservation, weighted-spin boundaries, adapter behavior, dock editing, import/export, animation reconstruction, exact legacy CSS/design invariants, result timing, sound invocation, clearing and disconnect handling. No production wheel, redeem, subscription, chat message or OBS source is activated by build tests.

## Implementation and migration reference

Restart Streamer.bot once after import so the preserved startup trigger runs `Wheel - Initialize`, then open Wheel in Universal Dock. Initialization normalizes the existing schema-2 profile container without changing its profile slugs, labels, weights, timings, position or appearance. Existing `Sub Spin` and `Selfcare wheel` actions are deliberately not exported: they remain in the installed profile with their IDs and triggers, and their `sub-spin` and `selfcare-spin` calls remain supported by the new engine. The old Node backend is no longer needed by the imported actions.

The package retains `portable.wheel.profiles`, `portable.wheel.state`, schema 2, `wheelActionMode`, the original two compatibility modes, the established default profiles, and the existing six core action IDs. Dock and renderer markup, styling, canvas drawing, easing, label fitting, positioning, palette, result timing and sound behavior come directly from the legacy Wheel files. The only user-facing addition is the trigger-adapter guidance and copy-profile-slug control in the dock.

Wheel 2.1.1 does not include the personal result-chat actions called after the existing adapters. Those remain private and continue to receive the `result` argument. The public package contains no legacy server route, personal static path or Node fallback. Roll back by restoring the Streamer.bot backup and previous package; saved globals are not deleted by package removal.


Optional checklist delivery captures spin identity and frozen result/category/context before dispatch. Save unknown intent before RunAction; match the checklist acknowledgement by normalized GUID and itemId. Persist the final status back into the current JObject tree (assigning an attached JToken can clone it). Default off, preview override false, no observer/Initialize retry; explicit retry never spins. See test-personal-checklist-engines.ps1 for unknown delivery/receipt-save failures and history-trim deduplication.

## Trigger bindings2.4.0

Separate private schema1 wheel.triggerBindings.private owns named bindings, bounded256event claims and128command acknowledgements. A hash over bindings guards stale settings; profile editor/import/Initialize never replaces bindings. Public state projects configuration plus bindingProtocol1/count/status; Phone Deck projects only declared fields/resources. Existing five Phone Deck control revisions stay unchanged. Public export adds6inert wrappers and no commands/events.

A binding freezes profile/announcement/checklist/busy/identity policy per event. Stable event identities hash with bindingUUID to produce deterministic spin IDs; claim before Spin. Exact spin selection drives checklist delivery and announcement, never a latest unrelated result or inherited argument. Checklist override applies only to the bound call; per-result none remains final. Announcement claimed before routing and never automatically retries. Native RunAction/Wait serialization is retained; no new durable queue. Bounded claims do not guarantee duplicate suppression beyond retained history.

Sources without IDs require explicit invocation fallback; no guessed login/timestamp dedup key. Adoption must preserve actual native trigger IDs/filter objects and command configuration. Existing private subscription wrapper includes a raid trigger: do not relabel/remove it silently. Keep private wrapper migration out of public exports. Native adoption uses Binding Health, not Initialize/Clear/spin; seed reviewed equivalent choices only after import, with shared profile/checklist/phone data backed up and preserved.

Tests: test-wheel-bindings-engines.ps1 executes actual Wheel+Redeem owners with synthetic chat, failed saves, duplicates/concurrent bursts, policy overrides and unknown recovery. Browser/Phone Deck fixtures verify inert setup/preview, resource privacy, confirmation and draft retention. No real subscriptions, redemptions, spins or chat are test side effects.

Wheel 2.7.0 separates feature readiness and removes the stale Chat - Twitch prerequisite before module-owned delivery. Optional resultSound is global and defaults disabled; omitted legacy Configure input preserves the saved setting. Spin freezes its choice. Wheel - Result Sound is an optional, triggerless wrapper (fa25557f-9073-4b91-995c-616d80432816). Gate plus persisted resultSoundRequests claim precedes Sound Player dispatch, whose request GUID is the spin GUID. Missing actions are silent; failed or unknown attempts never retry. Exact current spin/result window required, inherited source/pool arguments cleared, owner rejects busy media. Renderer only delegates a newly observed spin; initial/reloaded/reconnected snapshots never request sound. Old bundled MP3 is retained as a package compatibility asset, with no audio element or playback path. No alternate playback host added; no changes to Sound Player ownership.

The updated renderer also requires the current public Wheel sound feature to be available before delegating. A missing Sound Player package, disabled/unverified action or failed registry read stays silent, even if old native Sound actions remain imported. This check never starts a service or player. Native claims still gate competing views and unknown dispatch outcomes.

## Recovery scope review in 2.8

clear-recovery covers Wheel Engine/Clear only. checklist-recovery additionally requires installed compatible Redeem Checklist and its declared Engine/Add Local actions; it intentionally is not service-independent. Browser operations refresh scope observations, guard duplicate clicks/disconnects and confirm saved readback while retaining dirty profile edits. The initial delayed refresh no longer forces a draft overwrite. No native engine changes, durable ledger changes, trigger/action identities or Phone declaration/revision changes. Existing Requested Phone semantics are not promoted to confirmed acknowledgements.

check:wheel-recovery runs missing/disabled/unknown scope checks and actual Host/Phone Clear, actual native Wheel/Checklist unknown-claim Clear preservation and same-spin dedup recovery, retained full editor/renderer checks and a hidden recovery browser. Additional binding and optional Sound tests remain required for shared editor changes. All effects are synthetic.
