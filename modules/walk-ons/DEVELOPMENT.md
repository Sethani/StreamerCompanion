# walk-ons developer notes

## Implementation and migration reference

Reimport the included Streamer.bot export even if Companion already shows Ready. Version 2.1.0 incorrectly expected a child action's changed argument to return to its caller: audio could play while the caller rejected it, leaving the person eligible for every later message. Version 2.1.1 uses a unique request acknowledged in persisted sound state and retains that acknowledgement through playback completion. Roster and playback state updates are serialized. Existing action IDs, roster, private audio, command permissions and startup/going-live/explicit reset behavior are retained. Test continues without consuming eligibility; rejected or busy playback remains eligible.


## Sound Player 3.0.0 handoff

Walk Ons retains the four legacy sound action IDs as forwarders. Its roster engine delegates audio to Sound Player - Play Assigned and checks the matching persisted request ID. Video assignments also check their exact videoRequestId against the Video 2.7.0 owner. No child argument dictionary is a return channel. Sound Player owns the library, one pool draw, master gain and request claims. The owner-side migration map points unchanged inline assignments at stable opaque pools without writing the roster/ledger. New saved pool assignments use poolId. Inline choices remain supported and can be edited. Do not import an old bundled audio engine alongside the new owner.

## General chat-media rules (3.1.0)

Additive rules stay under config.rules with stable UUIDs and chatRulesProtocol1; existing schema2 roster, inline sound choices and named session remain intact. Roster Configure always retains current rules, protecting old clients. Dedicated rule saves use expectedRules hashes and bounded command claims. Rule eligibility lives separately in chatRulesSession; message hashes/test claims are bounded at256 and command outcomes at128. A durable intent precedes owner dispatch; accepted request identities determine consumption. Unknown playback blocks general rules and survives startup; explicit check reconciles owner receipts without dispatch. Existing startup reset still clears named/ordinary eligibility; adoption must use Health, never Initialize.

Named eligible entrances win; rules use ascending priority then stable creation order. First-ordinary observations precede selection, so a nonmatching first message stays nonmatching; qualified but busy/lower-priority rules remain available for future ordinary messages. One general effect per message hash, with no message text persisted. Tests bypass matching and remain eligibility-neutral. Rule reset is distinct from named reset and retains old event/test claims.

Sound/pool dispatch clears inherited source/compatibility arguments and requests rejectWhenBusy. Video uses the Video2.7 guarded request and exclusive-renderer protocols (internally brbRequestId/acceptedBrbRequests) with its own UUID and does not change BRB mix/history/session state. No player source/renderer/route change is required. Named sound forwarding and existing Phone Deck control revisions remain unchanged. Additive rule controls require protocol1; their native outcome is Requested on Phone Deck, with persisted owner acceptance checked for eligibility.

Run test-chat-media-rules-engines.ps1 for actual Sound/Video owner integration, test-chat-media-rules-browser.js for packaged UI, and test-phone-chat-media-rules.js for scoped dispatch/privacy/confirmation. Keep the separate legacy keyword example active until equivalent generic configuration is operator-reviewed; no migration or retirement follows from installing this update.

## 3.3.0 selected-player readiness

Companion >=1.9.0 evaluates six scoped features: settings, incoming automation, assigned sounds, rule sounds, rule pools and Video. The read-only availability consumer updates separate entrance/rule warnings without rebuilding forms, sending actions or blocking saves. Native PlayerProblem checks only the chosen action set, plus Video rendererProtocol=1 and brbRequestProtocol=1. Both named/rule Video paths now require the current owner; named Video also sends its own guarded brbRequestId so the owner cannot replace a concurrently active request. Missing preflight retains eligibility and creates no rule pending intent. Native ActionExists does not certify enabled flags; those are separately observed by host feature rows. Sound schema/owner code and media claims are unchanged. Native reimport required; settings schemas, lists, histories, legacy wrapper IDs and Phone declarations unchanged.
