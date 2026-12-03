# ADR 012 — GEDCOM: places as records, the standard before an extension

**Status:** accepted · 2026-12-03 · builds on ADR 003

**Context.** An audit of the mapping against GEDCOM 5.5.1 and 7.0 found one real loss and a number of places where a file said with an extension tag what the standard can say. The loss was places: GEDCOM knows a place only as a line of text under an event, so type, other names, the coordinates of every level but the lowest, notes, citations and media of a place were reported and dropped, and a place no event happened at vanished. GEDCOM 7 still has no place record. The GEDCOM-L addendum to 5.5.1 has one (`_LOC`), and it is what Ahnenblatt, webtrees (with its gazetteer modules) and other programs from the German-speaking world read and write.

**Decision.**

- **Every place is written as a `_LOC` record**, in both versions: `NAME` (the name first, then the other names with `DATE` and `LANG`), `TYPE`, `_GOV`, `MAP`, a `_LOC` pointer with `TYPE POLI` to the place it belongs to, `UID`, citations, media, notes, `CHAN`. `PLAC` under an event stays what it was (the hierarchy as text, `MAP`, the GOV id) and gains a `_LOC` pointer to the record, so a program that reads no records loses nothing it had before.
- **`_LOC` records are read into places** before any event: a `PLAC` with a pointer takes that place, one without finds it by its names, so a file may mix both. What a record says beyond the columns (`_POST`, a second link with `TYPE RELI`, a name with an abbreviation, the type as written) stays in the `extensions` of the place. Places carry `gedcom_xref` and `uid` like the other records (migration `place_records`), so pointers kept in extensions still resolve after an export. A link that closes a circle is dropped with a warning.
- **The standard before an extension, where a version has one.** GEDCOM 7: the GOV id under `PLAC` is `EXID` with the registered type `https://gov.genealogy.net/`; "never married" is `NO MARR`; a shelf mark without an archive is `REPO @VOID@` with `CALN`; the names of a place in other languages are `PLAC.TRAN`. GEDCOM 5.5.1 keeps the spellings other programs know there (`_GOV`, `_STAT Never Married`, `_CALN`). Import reads both forms in both versions.
- **More of the standard is read.** `SDATE` sorts an event whose own date is missing or only words (the structure stays as written). `CHAN` and `CREA` with a date and a time become `updated_at` and `created_at` of persons, families, sources, repositories and places, and are written from them; `CREA` only once a record was changed after it was created. `Tx.insertMany` takes these times for an import; everything else is stamped with now as before.
- **Addresses of extension tags.** A GEDCOM 7 file declares every `_TAG` with `https://urahn.app/gedcom/ext/<tag>` (before: `tilia.app`, which never answered; an imported declaration with that base is replaced). The site answers there: one page per tag Urahn writes itself (`apps/site/src/gedcom.ts`), and the overview for tags it only passes on. A test in core fails when the exporter writes a tag the site does not explain.

**Accepted normalisations** (stable after one cycle, in addition to ADR 003).

- The text of a `PLAC` that points at a record is rebuilt from the names of the place and the places above it. An event has a place, not a wording of its own: "Kulm" under a baptism of 1851 comes back as the name the place has in the tree.
- A parentless place record takes the levels above it from the first `PLAC` that names it with more levels.
- A first `NAME` with a validity or a language is the name of the place and one of its other names; the record is written with that line first instead of a plain one.
- A bare `NO MARR` under a family is the type "unmarried", not an event; with a date, a note or next to a `_STAT` it stays an event. A negated marriage without details that was entered as an event therefore comes back as the type.
- `CHAN` / `CREA` without a time, or with more than a date and a time, are kept as written and not turned into a timestamp. Times without a zone count as UTC.
- The file of a tree without living persons leaves out the places only their events happened at.

**Not done, on purpose.**

- **The portrait first among the media of a person.** GEDCOM 7 reads the order as preference, but the order is the user's; reordering would change it on the way back. `_PRIM` stays.
- **`DEAT Y` for `_LIVING N`, `MEDI` for the source type, an `OBJE` with a web address for `_URL`.** Each would add a record the user did not enter or say less than the extension does.
- **`_PLAC` records** (Family Historian, Legacy) are still only kept, not read.

**Consequences.** A file written before this change reads as before. A project that imported a file with `_LOC` records before this change still holds them as records it only passes on: its export carries those next to the records of its places, and such a file read into a new project shows these places twice. One read by an older Urahn keeps the `_LOC` records as they are and finds its places by the `PLAC` text. Files grow by one record per place and one `CHAN` per record. The round-trip gate of ADR 003 now compares the names, notes, citations and media of places as well, and runs over files in the dialects of Ahnenblatt, Gramps and webtrees next to the existing three. Those fixtures are written by hand after what these programs write; exports of the programs themselves, MacFamilyTree's above all, and the test files of gedcom.io are still missing.
