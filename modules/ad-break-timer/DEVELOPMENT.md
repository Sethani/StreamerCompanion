# Ad Break Timer engineering

Native owner: `adBreakTimer.private.v1`; public envelope `portable.adBreakTimer.state`, feature `adBreakTimer`. There is no scheduler, HTTP request, OAuth token, chat action or commercial API in this module. The existing private scheduler remains independent and unchanged.

Ad Run is trigger 139. Read `adLengthMs`, otherwise `adLength` seconds; reject invalid/missing duration rather than using a requested/default length. Optional ISO `startedAt`/`timestamp` anchors delayed notifications; expired/stale/future starts are rejected. Retain 128 explicit event IDs/start timestamps across restart. Without identity/timestamp, coalesce events throughout the active break and ten seconds after expiry. A later identity-free replay cannot be distinguished from a new real event; no exactly-once claim is made for that case.

Named Timers 1.1 owns the display via Set/Clear Owned Timer. Absolute end time is fixed; the display run ID and monotonic generation prevent a stale clear/set from removing or extending a newer card. A hidden card gets a fresh display generation when enabled again, keeping the original ad end. Health can republish a saved active display without extending it. Tombstones prevent replay after clear, bounded to 64 owners; no expired owner tombstones are silently evicted. No writes to ordinary timer globals or Countdown state.

32 persisted request intents/results prevent repeated phone/UI operations. Settings compare config revision, not rapidly changing publication revisions. A saved mutation may precede an unsuccessful renderer handoff; failure text tells the caller to check status. Corrupt or unsupported private JSON is not replaced by defaults. No action effects occur on package installation or provider discovery.

Primary trigger contract: https://docs.streamer.bot/api/triggers/twitch/ads/ad-run . Test real source engines with synthetic Ad Run notifications and a fake native owner bridge, then compile against the installed interface. Real Twitch delivery and audience visual checks remain separate acceptance steps.

## Cleanup scopes in 1.2

Own-wrapper scopes separate Disable/Clear/Configure/Health/Enable/event from Preview dependencies. Native Ready(clearOnly) verifies actual timer schema/feature/owned protocol and selected Engine/Clear or Set presence. No display record needs no cleanup call. Clear receipts are verified by exact owner run becoming inactive or being replaced; missing state is not confirmation. display.clearAttempted persists before effect and prevents resend after uncertain outcome/restart, while readback can resolve lost replies/manual cleanup. Clear Preview skips Sync for real ad state. Native import required; existing action/Phone identities unchanged. check:ad-timer-recovery uses real ad/Named Timers engines, actual Host/Phone minimal Disable, missing/disabled/unknown imports and hidden controls; no real ad/chat/timer/OBS effects.
