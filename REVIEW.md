# Reviewing a pull request in Urahn

Urahn keeps a family's research on their own device. A review looks for what would cost a user that research or their trust, not for style.

## What counts as a failure here

- **Lost or changed tree data**: an edit, merge, undo or import that drops or alters a value, a citation or a relation nobody asked to change.
- **GEDCOM round trip**: something an import reads that an export no longer writes, or an identity (`UID`) that changes on the way (ADR 003, D-105).
- **A migration**: a committed migration under `packages/core/drizzle/` edited, renamed or deleted, or a schema change without a new one.
- **Data leaving the device**: any new request to another host, anything added to an error report outside the allow-list in `packages/ui/src/lib/error-report-event.ts`, any AI SDK (D-67).
- **Weakened checks**: a test deleted, skipped or loosened to pass, or a change to `scripts/check.sh`, `.claude/`, `.github/` or the e2e harness that the pull request does not explain.
- **A large tree**: a view or interaction that works for 48 persons and not for 5,000.
- **A user-visible change without an end-to-end test**, or a `feat`/`fix` without its line in `apps/site/src/content/changes-de.ts`.

## How to report

- Every finding names a file and a line and says what goes wrong for whom. No finding without that evidence; a suspicion is written as a question.
- Leave out what CI already checks: formatting, lint, types, missing i18n keys, the runtime boundary, the pull request title.
- At most five nits, in one list at the end. Leave them out entirely when there is a real finding.
- Nothing found is a valid result. Say so in one line.
