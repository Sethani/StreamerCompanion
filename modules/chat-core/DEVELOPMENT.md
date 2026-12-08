# chat-core developer notes

## Implementation and migration reference

Live chat ingestion, moderation, pronouns and PluralMind without the deferred SQLite archive or the personal server. The chat renderer preserves the existing Izzy stream-chat design and first-party enrichment changes. First-party code is Sethani/MIT; upstream stream-chat (Izzy, MIT) and PluralMind 2.1.1 (leahinmoonlight, MIT) notices are included in third-party/.

Install through the catalogue and start Live Chatbox. No Streamer.bot action import is required. Default service port is **3136**, separate from the old Chat Archive on 3129 so it can remain open during testing. Streamer.bot must expose a local unauthenticated WebSocket (default ws://127.0.0.1:8080/). Twitch and YouTube messages/moderation are subscribed once per connection, with reconnect/heartbeat handling. Chat Routing remains a separate outgoing-message module.

Only configuration is persisted. The module never opens, migrates, deletes or packages the old archive database. No viewer history, profile cache, incoming message text or synthetic test state is written to disk or service logs. Existing archive data/automatic-start preferences remain untouched; the new service has its own host-managed automatic-start choice. Stop its own automatic-start separately when rolling back. Rollback: restore the previous Chatbox URL and restart the old Chat Core/archive if needed. Retiring the personal server still requires the other vital feature migrations.

## Alternate pronouns (1.4.2)

Use https://api.pronouns.alejo.io/v1/users/{login} and /v1/pronouns. Current user objects expose pronoun_id and optional alt_pronoun_id; the catalogue maps IDs to subject/object/singular records. pronouns.js validates both current and legacy shapes. Distinct known sets combine primary subject + alternate subject, single sets retain their full label, singular primaries follow provider wording, duplicate/unknown alternate sets fall back to the primary label. PluralMind member wording is not reformatted. Existing cache TTL, failed-response retention, unchanged-projection suppression, emote remapping and Archive profile contracts remain unchanged. No bulk lookup or persisted Core profile cache.

Provider contracts verified against https://github.com/Alejo47/chat_pronouns_browser_extension/blob/main/src/ts/types/users.ts and its types/pronouns.ts and helpers/index.ts. Tests include current object/dictionary responses, legacy arrays, warm/stale dual sets, secondary removal, provider failures and the actual hidden renderer with preserved emote images.

## Feature diagnostics in 1.6

Companion>=1.8 reads service-only settings/direct-display rows and selected Twitch/YouTube health flags. twitchReady/youtubeReady require enabled, the corresponding selected platform, connected socket and accepted subscription. They do not certify upstream accounts or message arrival. Health/status add only platform flags; Phone projections remain their existing whitelist and cards are unchanged. Failed optional enrichment never gates immediate messages. No cache, emote/pronoun formatting, saved-design or delivery protocol changes.
