# Embedded Widgets developer notes

Validation: npm --prefix companion run check:embedded-widgets. The fixtures use disposable data/ports and synthetic local embeds. Real provider delivery and private OBS adoption remain separate off-stream acceptance.

Open Settings, add a widget, choose its Tangia or generic routing group, enter the provider's HTTP/HTTPS embed URL and adjust its box. Enable the widget/master and Save explicitly; select its group's visibility in Source Modules. Keep the existing combined OBS source: do not add a separate widget source. Existing private legacy installations must complete their backed-up ownership/data handoff before migrated URLs are enabled.

## Direct route (1.2.0)

Config version 1 adds optional displayMode, normalized to aggregate for old saved data without writing the file. Saves that omit the field preserve the current choice. A mode change requires both old/new master disabled and the durable owner idle; it returns Locked (423) rather than a revision conflict, preserving the editor draft through recovery. Every accepted save increments the existing configuration revision.

/direct is top-level-only and has frame-ancestors none. /overlay retains parent-origin/channel and heartbeat checks. Both use the same renderer, renderer CSRF and unchanged v2 owner record. Acquire/heartbeat validate route (legacy omission means aggregate) and configuration revision; release remains valid across routes for an exact old owner. Mode checks and owner persistence are synchronous after request parsing. Routes cannot both win a mode-save/acquisition race. No timeout transfer is added.

A routing epoch change discards an obsolete asynchronous result without releasing a still-valid owner; absent parent authority or closure still clears/relinquishes. This prevents ordinary rapid scene changes from reloading retained widgets. Wrong-route pages and the settings editor never create external frames. Public health/Phone status include only display mode and booleans/counts, never private URLs or owner IDs.
