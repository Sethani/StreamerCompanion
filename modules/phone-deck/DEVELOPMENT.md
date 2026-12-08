# phone-deck developer notes

## Implementation and migration reference

Version 2.0.4 uses the existing OBS WebSocket's state events instead of scanning every input after every event or two-second UI tick. Structural changes coalesce into affected-inventory reads. Lightweight status reconciliation runs about every six seconds, with a full inventory reconciliation about every thirty seconds to recover missed events. Explicit refresh and button actions retain fresh target checks and readback. Reconnects never replay actions or clear pairing/layout data. The initial-load, offline and stalled-socket recovery from 2.0.3 is retained.

Reviewed legacy mappings retain card identities/layout/targets. Guided launch stays guided; legacy countdown Start resumes paused timers and leaves running timers alone. Combined widgets show independent Video/Wheel status and available launch progress. Writing cards remain parked. There is no public legacy Import settings option.

## Phone network setup (2.1.0)

Loopback-only administration manages a private signing authority, staged TLS identities and atomic active manifest. Existing legacy certificate/key files remain a read-only fallback until explicit repair. Renewal replaces the HTTPS secure context in place; failed persistence restores it. No OBS/native controls are dispatched. Signing keys and auth stay in module-data; never package or log them. Back up the entire tls directory with other private state.

Offline X.509 and QR bundles are pinned and licensed. Rebuild with npm ci in scripts/phone-network-vendor, then node scripts/vendor-phone-network.cjs from the repository root. Requires Node 22.12+; tests also exercise Electron 38's TLS implementation. reviewed-assets.json records bundled dependency versions and SHA-256 hashes.

Run node companion/scripts/test-phone-network.js and node companion/scripts/test-phone-network-browser.js. Synthetic checks cover first setup, same-authority repair, listener continuity, rollback, legacy adoption, public-only expiring transfer, authorization and actual Electron UI. Real Android/iPhone trust and Windows firewall reachability require operator verification.
# Optional public connection (2.5)

`tunnel-settings.js` validates an explicit HTTPS origin and operator Access acknowledgement. Runtime exposes an optional HTTP listener on `127.0.0.1:3148` using the non-admin handler, never the trusted local management handler. Exact public Host/Origin checks and existing pairing, CSRF, revocation and operation-ledger rules apply. Forwarded headers never grant trust; management rejects proxy headers. Public clients cannot read or change connection/provider settings, certificates, pairing codes or device administration.

`tunnel.json` is private, revisioned state. Failed bind/save rolls back enablement. An occupied optional port at startup reports an error while local management and LAN HTTPS remain available. Disable closes public connections without replacing LAN TLS or clearing pairings, configuration or request history. Cloudflared validates Access tokens via Protect with Access; the app's acknowledgement is not policy verification.

Validation: `companion/scripts/test-phone-tunnel.js` covers paired loopback separation, Host/Origin/CSRF, admin proxy rejection, remote management denial, pairing budgets/cookies, synthetic OBS dispatch/dedup/revocation, persistence, failed saves, occupied ports and disable. `test-phone-network-browser.js` exercises the real settings UI in hidden Electron, including Access acknowledgement, enable, public pairing URL and disable with LAN TLS retained. Existing Phone Deck, network and installed-service tests also pass. No real Cloudflare account or handset is exercised by these fixtures.
