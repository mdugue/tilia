# ADR 003 — Lossless GEDCOM round trips

**Context.** Tilia's model (events with participants, per-parent relations, place rows, shared citations) is richer than GEDCOM, and real files are full of vendor tags (`_SHAR`, `_FREL`, `_MARNM`, …). Users must be able to move between programs without losing data, and 5.5.1 and 7.0 spell the same things differently.

**Decision.** `packages/core/src/gedcom` maps in three layers: syntax (`syntax/`), import (`import/`, tag → handler tables, rows built in memory, one atomic write) and export (`export/`, from a `TreeSnapshot` only). The quality gate is the round trip: import → export → import yields the same tree, and a second export is byte-identical.

**Rules.**

- **Nothing is dropped.** A substructure without a column goes to the `extensions` JSON of the row it belongs to; the unmapped children of a mapped structure are kept as a _shell_ (same tag, no value, e.g. `PLAC` > `LANG`) that export merges back. Level-0 records without a table (`SUBM`, `_LOC`, `_PLAC`, media without bytes) go to `tree_meta.gedcom_extra_records`, the header to `gedcom_header`. `CHAN`/`CREA` are kept like any other extension.
- **One internal spelling.** Tags are stored as the standard of the version that defines them. Export to 5.5.1 writes 7.0-only tags with an underscore (`UID`, `EXID`, `SDATE`, `PHRASE`, `TRAN`, `NO`, `CROP`, `MIME`, `INIL`, `SCHMA`, `CREA`); export to 7.0 does the same for 5.5.1-only tags (`ROMN`, `FONE`, `RELA`, `AFN`, `RFN`, `RIN`, `BLOB`, `SUBN`); import strips the underscore again. 7.0 declares every `_TAG` in `HEAD.SCHMA`, reusing imported URIs, else `https://tilia.app/gedcom/ext/<tag>`.
- **Dialect per version, one model.** Participants: event-level `ASSO`+`ROLE` (7.0) or `_SHAR`/`_SHAN`+`ROLE` (5.5.1, plus `ASSO`+`RELA Godparent`). Relations: `PEDI` when both parents agree, else `_FREL`/`_MREL`. Negation: `NO` / `_NO`. Shared notes: `SNOTE` / `NOTE` records, re-shared by `gedcomXref`. `HUSB`/`WIFE` follow sex, else slot.
- **Hints, not columns.** `_STAT`, `_TYPE`, `MEDI`, `ADOP.FAMC` refine a derived value and stay in `extensions`; export writes its own hint only when the stored value no longer follows from them.
- **Stable ids.** `gedcomXref` is reused while unique in the file, otherwise `I1…`, `F1…`, `S1…`, `R1…`, `O1…`, `N1…` are generated; identity for matching is `uid`.
- **Media need bytes.** `media_items` rows exist only for files that came with the import (GEDZIP); other `OBJE` structures stay extensions and are reported.
- **Accepted normalisations** (stable after one cycle): substructure order, `NAME` rebuilt from pieces, redundant `PEDI birth` / `_PRIM` / `TYPE birth` omitted, inline citations and inline media become records, empty `PLAC` levels dropped, MAP repeated on every `PLAC` of a place. Not expressible in GEDCOM: place types and coordinates of parent places (kept only via `HEAD.PLAC.FORM`), historical place names and notes or media on places (both reported as export warnings).
