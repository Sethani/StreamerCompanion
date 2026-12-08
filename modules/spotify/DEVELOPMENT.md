# spotify developer notes

## Implementation and migration reference

Commands show **Requested** after Spotify accepts the API request. The widget independently reads playback, track, artist and volume; it does not prove audible output. No automatic mutation retry occurs. The owner stores recent request IDs privately to prevent duplicate dispatch after a lost response or service restart. Its narrow `/api/spotify/phone-deck/` endpoints enforce exact loopback Host/Origin and a session CSRF token. Version 2.0.8 adds OBS Connected (14001) and Streamer.bot Started (706) to the existing scene bridge; reimport is required. After the existing debounce, the bridge reads the current program scene instead of trusting a queued event name. The service also requests one snapshot after listening to cover native/service startup order. Scene requests are serialized, and an identical current scene is ignored even after manual Pause releases ownership. No automatic mutation retry occurs after an uncertain result. Existing Phone Deck declarations and operation histories are unchanged.

Regression checks: `node scripts/test-stream-launch.js` (isolated Spotify service), `pwsh -NoProfile -File scripts/test-spotify-scene-bridge.ps1` (actual bridge source with recording adapters), and existing Spotify Phone Deck owner/provider tests.
