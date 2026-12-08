# Phone Deck

Build an editable phone deck for OBS and optional Companion modules. Basic OBS controls work independently of Streamer.bot or feature modules. Installing a module makes its supported controls available to choose; it never adds cards automatically.

## Connect OBS locally

1. Install Phone Deck from **Catalogue**. Expand its **Installed** row, **Start** the service and open **Settings** or **Open controls**. It is also in [Universal Dock](../universal-dock/README.md). Requires Companion 1.8.0 or newer.
2. In the deck's **Settings → Connections**, expand **OBS connection**. Enter your OBS WebSocket v5 address, normally `ws://127.0.0.1:4455`, and password, then **Save connection**. A blank password preserves the saved password; use Clear saved password only when intended.
3. Check OBS status before using controls. OBS must be open and its WebSocket server enabled. Local management uses loopback port **3142**; passwords stay server-side.

For optional module cards, expand **Module connections**. Enable **Discover installed Companion modules** with the Companion loopback address, normally `http://127.0.0.1:3135`. Enable **optional Streamer.bot controls** and enter its WebSocket address/password if the chosen providers require them. Press **Save optional connections**. Missing/stopped modules, missing imports and unavailable resources disable only their affected controls.

## Pair a phone

Handset access uses HTTPS on port **3125**. In local **Settings → Phones → HTTPS setup / repair**, follow the three steps. No external certificate tools or service restart are required.

1. **Trust certificate:** for a new setup, confirm the one-time phone trust step and choose **Create new trust certificate**. For an existing setup, expand **Keep trust from an existing setup** and choose its matching root CA certificate and unencrypted signing key, then **Adopt matching authority**. Adoption verifies that it signed the current Phone Deck certificate before changing anything. For mkcert, the default Windows folder is `%LOCALAPPDATA%\mkcert` unless CAROOT was customized. Keep the signing key private.
2. **PC address:** choose your shared Wi-Fi/Ethernet address, or a hostname resolving to this PC, then **Apply address and certificate**. VPN/virtual adapters are excluded from suggestions. Review the choice: detection never silently changes your address or certificate. The certificate activates without restarting OBS or other services.
3. **Phone trust:** if your phone already trusts the same authority, skip this step. Otherwise choose **Show phone setup QR**, scan it on your phone, and download the public trust certificate/profile. Compare the fingerprint in the phone's certificate details against the fingerprint shown on your PC before trusting it. The HTTP setup link expires after ten minutes; **Done — close setup link** closes it immediately. It serves only the public certificate, with no deck controls or private keys. A manual public-certificate download is also available.

On **Android**, install the downloaded CA certificate through Settings → Security / Encryption & credentials → Install certificate → CA certificate. Names vary by device. On **iPhone**, install the profile through Settings → General → VPN & Device Management, then enable full trust under General → About → Certificate Trust Settings.

Under **Pairing**, use **Generate code**. Open the displayed HTTPS link or QR code on your phone, enter a Device name and Pairing code, then **Pair device**.

### After a router or IP address change

Open the local settings on your PC, check the detected LAN address, and **Apply address and certificate**. Renewal uses the saved authority, so phones that already trust it need no new trust installation. If you previously supplied only certificate/key files, adopt their signing authority first; if it is unavailable, explicitly create a new authority and trust it once on each phone. Existing legacy TLS files are retained.

Open the updated HTTPS link. A changed address is a new browser origin: you may need to pair again and replace the old home-screen shortcut. Cards, existing pairing records and saved connections remain intact. Certificate expiry/mismatch and a disconnected saved IP produce a warning in the local deck; renewal is explicit.

Keep PC and phone on the same reachable network. Allow the installed Companion program on Windows **Private** networks: HTTPS uses TCP **3125**, and the temporary public-certificate transfer uses TCP **3126**. A rule limited to 3125 does not cover setup. Guest-network isolation or VPN LAN blocking can prevent access. Do not port-forward these ports to the internet. If temporary transfer is blocked, use the manual public-certificate download and transfer that file to the phone.

Paired phones can use and edit the deck, but cannot change backend credentials or pairing administration. Revoke a device from the local Phones settings when needed. Pairings expire after 180 days; restarts and upgrades preserve their identity/expiry. The Companion installation API bearer token is never requested on the handset.

## Add and edit cards

1. Choose **Edit deck**. Select a Page or use **+ Page**. Card and Page have separate tabs.
2. Use **+ Button**, **+ Widget** or **+ Input**. Choose a Label and Action/input/widget type. For module controls, choose its Module action and any required saved resource; Search module controls can narrow the list.
3. Adjust appearance, size, colour and icon as desired. Existing cards can be selected, duplicated and reordered; pages can also be reordered.
4. Press **Save deck** to apply the draft, or **Discard draft** to reload the saved deck. Closing the editor retains the draft and blocks execution until it is saved or discarded. Search never changes configuration.

Wide windows show the deck beside the editor; phones/narrow docks use a dedicated editor view. Settings for Connections and Phones are separate from card editing. Deck, connection and phone-address saves are independent operations.

## Choose the right control

| Control area | Behavior |
| --- | --- |
| OBS base/common controls | Scenes, input mute/volume, scene/group visibility, recording, Studio/preview transitions, replay buffer and virtual camera where supported |
| Raw OBS Start/Stop | Direct streaming controls; no countdown, music or launch automation |
| Stream Launch | Guided Go Live with configured automation and progress |
| Countdown | Saved/custom/preset timing and status; existing Start cards resume paused timers and leave an already running timer alone |
| Module actions/widgets | Each installed owner's declared controls, saved resources and status, including Sound/Video, Audio Routing, Cameras and Reactive Guests |
| Optional Streamer.bot controls | Title/category helpers and a custom-action picker; Bot Chat Routing supplies a separate bot-message form |

Streaming controls require a 1.2-second hold or keyboard confirmation. Unsupported OBS features explain their prerequisites. Actions can change the real stream, recordings, audio, overlays or chat; use each module's guide to understand its scope.

## Status, uncertain outcomes and updates

OBS and Streamer.bot status are independent. Status updates automatically. **Refresh** rereads OBS. **Check module status** appears only when a module needs read-only recovery after stale/unavailable state or an unconfirmed operation; it never retries the original action.

Execution never retries automatically. OBS changes use readback where available. **Requested** means owner dispatch/acceptance unless a matching persisted terminal acknowledgement proves completion. Audio Routing can report partial completion; Wheel and Video report Requested. Unknown outcomes block that owner until an explicit read-only status check succeeds. Inspect the real outcome before sending another action.

The latest 256 operation records persist across restarts. Updates preserve card identities, layout, targets, pairings and TLS identity. Open pages are not automatically reloaded during upgrades; save/discard any older editor draft before refreshing when a new interface is installed. A service restart briefly disconnects phones; reconnects never replay actions or clear pairings/layout and refresh the session token.

## Troubleshooting and private backups

### Optional Cloudflare connection (2.5)

Use **Settings → Phones → Use a public HTTPS address** for a stable phone address across Wi-Fi and Ethernet. The LAN HTTPS connection remains available independently; this option preserves its certificates and trust authority.

1. In Cloudflare, create a self-hosted Access application for your full deck hostname, with an Allow policy restricted to your own login. Protect the entire hostname, including `/api/`.
2. On the tunnel running on this Windows PC, add a public hostname route to **HTTP `127.0.0.1:3148`**. Enable **Protect with Access** for that application. Leave **HTTP Host Header** unset. A tunnel inside Docker cannot reach the Windows listener through its own `127.0.0.1`.
3. Keep caching bypassed for the hostname. In Companion, enter the public HTTPS address, confirm that Access protection is configured, enable the connection and apply it.
4. Generate a pairing code in Companion. Open the public `/deck/` link on your phone, complete Access login and pair. A different browser origin needs pairing again; existing cards and LAN pairings are retained.

Cloudflare provides public HTTPS; the origin listener is HTTP bound only to Windows loopback. Never route management listener **3142**, Companion **3135**, or the certificate-transfer listener through a public tunnel. The tunnel endpoint always requires phone pairing, including requests arriving from loopback. Connection settings, certificates, pairing codes and device administration stay local. The confirmation checkbox records your configuration acknowledgement; it does not inspect your Cloudflare policy. Verify that an unauthenticated visitor is challenged by Access before using the public address.

If the optional port is occupied, local settings and LAN HTTPS remain available and show the error. Disabling the public connection closes its listener and preserves the deck, pairings and local certificates. No new Streamer.bot import is needed. Include private `tunnel.json` in your existing Phone Deck backup.

If a phone cannot connect, check that the service/HTTPS listener is running, the saved address matches its certificate, the phone trusts its issuer and the computer is reachable on your network. If OBS controls are unavailable, check OBS and the saved WebSocket connection. If only module controls fail, check discovery/native connection settings, the module service/import and its selected saved resources. Missing resources are never substituted.

Exact Host/Origin/CSRF checks protect private writes. Pairing administration stays local. Offline navigation shows a reconnect message; the service worker never caches credentials, API responses or mutations and removes old shell caches.

Back up private `config.json`, `connection.json`, `providers.json`, `phone.json`, `auth.json`, `operations.json` and `tls/` together; never distribute them. Stop the service before a consistent filesystem backup. Stopping closes both listeners and owner connections; the service also exits if its Companion parent disappears. Optional integrations need no app rebuild.

First-party code: Sethani, MIT. Lucide retains its ISC notice in `third-party/lucide.txt`. Offline certificate/QR dependencies retain their notices in `third-party/phone-network.txt`.

Editing and pairing work without OBS. Companion shows HTTPS handset and OBS-control availability separately. Module cards continue to check their individual providers.

Companion 1.8 checks declared native actions per feature, including disabled or unverified imports. These checks never run actions and do not confirm rendering or audible output. Runtime owners still validate each requested operation.

## Scoped native controls (Phone Deck 2.4)

Companion 1.10 can report verified action scopes separately from whole-module import status. Phone Deck uses those scopes when its configured Streamer.bot URL exactly matches the endpoint observed by Companion. A verified native control can then work with an unrelated missing import; missing/disabled/unverified dependencies or ambiguous action identities disable only the dependent control. Keep the two connection URLs consistent to use this partial-import support. Existing fully ready legacy providers retain their ID-based behaviour; older Companion registries without scope data keep their previous whole-module import gate. Phone Deck still installs on Companion >=1.8; 1.10 is needed only for scoped partial-import proof.

Only registered UI action names from Companion are accepted as scope observations. Each dispatch refreshes module inventory, then verifies the target native ID/flags and reads only the selected declaration's state; it does not refresh every unrelated provider or query all globals. Service-backed owners, incompatible/broken/stopped/removed modules and unavailable inventory retain their existing gates. Scoped status reads remain restricted to declared globals and whitelisted projections.

This readiness change does not add cards, change control IDs/revisions, bypass confirmation/hold/resource validation, alter native/service permissions, or retry a request after uncertain delivery. Existing durable request/acknowledgement records remain authoritative. No new native import, OBS/device/filter/certificate change or signing-authority replacement is part of this update.
