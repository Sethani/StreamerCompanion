# reminders developer notes

## Implementation and migration reference

The retained action IDs, command IDs and `portable.reminders.state` key are preserved. On the first explicit **Load/migrate saved reminders** action (or the next Streamer.bot startup), legacy items, completion history, limits and unknown fields are copied without changing their IDs into `portable.reminders.private`. The original state key becomes a content-free readiness envelope for Companion. Do not delete either global during migration. Importing the package alone does not modify the backlog.

Back up the existing Reminders actions, commands and both reminder globals before import. The import replaces the retained eight action and two command identities in place. The obsolete experimental `Reminders - Show`, `Reminders - Hide` and `!remshow` entries are not exported; disable or remove those separately if they remain in Streamer.bot. Roll back by restoring that backup and the previous module package. Do not remove the legacy server until every other selected feature has migrated; Reminders itself has no personal-server dependency after import and initialization.

Automated tests use synthetic names/messages and isolated ports. They compile the actual C# engine, verify legacy-state migration, owner-only lookup, content-free public state, lifecycle controls and atomic state preservation, and exercise the hidden dock through the packaged host. Tests never run a real chat command, send a message, expose the installed backlog or alter production globals.

Universal Dock lists unresolved and completed records, filters by target, and provides Done, Restore and Delete controls. Delete requires confirmation. Opening or refreshing controls never executes an action. Reminder text is rendered with `textContent`; the module has no audience renderer or overlay controls.

## Scoped controls in 1.3

Companion1.10 action readiness separates each lifecycle wrapper plus Engine from optional command/sender imports. Engine is explicitly registered for the existing Phone native-ID contract; declaration/card IDs and revisions are unchanged. Public feature rows contain no reminder content. The private page reads the named reminder global while connected even without imports; polling never initializes or mutates it. A mutation requires fresh scoped readiness, a newer private revision and the expected item state before displaying success. This is readback, not a request-bound native acknowledgement; no retry is attempted on failure/unknown response. Native C# and persisted schemas are unchanged.

check:reminders-optionality runs actual Host/Phone partial-import coverage, existing backlog/packaging/native tests and hidden scoped browser checks. Original lifecycle/migration browser coverage remains separately available through the hidden browser launcher. All tests are isolated and synthetic.
