# Release preparation — December 8, 2026

Status: PUBLICATION COMPLETE. See [verified publication](release-publication-20261208.md) for official downloads, immutable hashes and actual verification. The sections below retain preparation evidence. The application candidate is Companion 1.10.1; module packages retain their independent versions. The existing installed setup is unchanged by release preparation.

## Scope

The accumulated changes add per-feature optional dependency checks, Basic Chat alternatives to advanced routing, independent module settings and recovery controls, and quieter normal module summaries. Feature additions include Stream Check-in, Named Raffles, ad countdown integration, Auto Shoutouts settings, optional Wheel triggers/sound/checklist integration, listener audio and the protected Phone Deck tunnel endpoint. Existing media, timers, chat pronouns/emotes and startup handling have received repairs.

Native modules require their matching imports where implementation changed. Installing a module package alone does not update Streamer.bot actions. Preserve customized native wrappers, command permissions, private data, Phone cards and durable operation history. Unknown outcomes must not be replayed automatically.

## Known issues and acceptance limits

- Starting Soon still has an operator-reported startup issue. The precise symptom is not recalled; investigation is deferred to the next normal stream setup. Music is intended to start on stream start, not scene entry. Prior controlled tests do not close this bug.
- Named Raffles human multiple-account/no-repeat and handset checks remain deferred; synthetic coverage is recorded separately.
- The listener transition-audio leak investigation remains parked.
- Production adoption and Phone Deck public connection were accepted locally. This is separate from public release validation and publishing.

## Repository hygiene

The public repository ignores generated build/output folders, local module data, logs, databases, environment files and certificate identities. Source, tests, guides, package locks and reviewed vendored dependencies remain trackable. Do not ignore source merely to make the working tree appear clean.

The separate personal streaming repository now ignores all runtime output except its placeholder. Previously tracked runtime files were removed from the index while every local file was preserved. This does not erase historical commits. That repository and its one-off adoption scripts are not part of the public application release.

A local credential-pattern scan of trackable text found one synthetic test credential in the public fixture and no likely credential literals in personal source. Pattern scanning does not prove that no secrets exist. No live credentials or private backup contents are release assets.

## Validation and artifacts

- `npm run check` passed against the release source.
- The actual-source native action harness passed, including startup regression coverage. This does not close the real Starting Soon issue.
- `npm --prefix companion run check:phone-tunnel` passed: security, hidden settings UI and disposable installation/lifecycle.
- Application packaging and the complete hidden packaged desktop acceptance suite passed. The desktop fixture was corrected for the approved compact Ready/Stopped labels and version-free normal heading; actual service state and installed versions are still asserted.
- Built 34 independent module candidates: four new modules, 29 version advances, one unchanged published package (Bot Chat Routing). No changed package reuses a published version. The development-only Update Probe is excluded.
- The application archive has the same ASAR hash as the locally installed 1.10.1 build. No live upgrade was performed.

Ignored local receipts, logs, module candidates, application ZIP and checksums are under `companion/out/release-preparation-20261208/` and the adjacent `release-*-20261208.log` files. Exact source commit provenance belongs in the artifact receipt after committing, avoiding a circular self-reference here. The personal repository separately passed syntax checks for 219 changed JavaScript files; this is not full legacy-runtime acceptance.

## Remaining release work

- Review/merge the release source and run hosted CI before public publication.
- Publish application/module releases and update the distribution catalogue from the reviewed source commit, retaining immutable checksums. Do not republish the unchanged module or overwrite existing release bytes.
