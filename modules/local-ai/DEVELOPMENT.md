# local-ai developer notes

## Implementation and migration reference

Management uses **3145**. Origin-less loopback native JSON clients call `POST /api/warmgeneration/raid` or `/api/warmgeneration/shoutout` and receive plain text. Generation routes reject browser Origin/Fetch headers and provide no CORS. They accept structured legacy facts only, not arbitrary prompts, endpoint overrides or model overrides. Browser previews/settings/warm commands use separate same-origin CSRF-protected routes. Private settings require revisions, atomic saves and explicit conflict resolution; failed saves preserve the previous configuration. No installation bearer token is exposed.

Optional Phone Deck contribution: read-only status. No phone cards are added automatically. No overlay, Streamer.bot import or Companion rebuild is required for the package itself. The existing private raid/shoutout callers need a separate backed-up endpoint handoff; no public legacy Import settings control is added. Writing Challenge's parked classifier is excluded. Model weights/software are not bundled or licensed by this package.



## Independent controls foundation

This package retains its Companion >=1.3.1 minimum because its settings already serve their own assets and treats Universal Dock as optional. Native action bodies, identities, state and Phone Deck declarations are unchanged. Host-owned /api/public/runtime/v1/ provides the transport, registry and styles for browser modules; old Dock shared URLs remain host compatibility aliases. Local AI already serves its own settings assets. Test the actual package with only this module installed, including settings/data preservation and missing-Dock behavior. No reimport is required solely for this foundation update.

## Feature diagnostics in 1.2

Companion>=1.8 separates service-only settings/fallback rows from enabled/configured/backendAvailable/modelAvailable generation checks. Health exposes engine.state observations without probing, warming or generating; unknown/null never counts as verified. Existing engine invalidation and request-time fallback stay authoritative. Ollama external setup is optional for the package and required only for selected AI generation. Existing Phone projection/card IDs, private config schema, conflict handling and native generation endpoints remain unchanged.
