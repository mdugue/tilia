# Domain analysis

> The research of November 2026, kept as it was then. For the current schema see `packages/core/src/schema` and the ADRs in `docs/adr/`.

What the established genealogy programs model, where they lose data, what GEDCOM 7.0 changes for an importer/exporter, and how Urahn's schema (`packages/core/src/schema`) answers each point.

Scope and confidence: statements about third-party programs come from vendor documentation, community schema documentation and the GEDCOM 7.0 specification (gedcom.io). Where a behaviour is version-dependent or could not be confirmed, it is marked "reported" or "unconfirmed". Verify against real export files before relying on a detail in importer code.

## 1. Competitor data models

### 1.1 Overview

| Program | Storage | Platforms | Model style | GEDCOM 7 |
| --- | --- | --- | --- | --- |
| Family Historian 7 | The project file is a GEDCOM 5.5.1 text file with `_` extensions | Windows | GEDCOM records, edited directly | Import and export incl. GEDZIP per vendor (introducing release not stated) |
| Family Tree Maker | Proprietary database file (`.ftm`; reported to be SQLite-based in recent versions) | Windows, macOS | Person / relationship / fact | Unconfirmed; exports 5.5.1 |
| Gramps | SQLite by default (BSDDB earlier); objects serialised per row (pickle blobs, JSON from 6.0) | Linux, Windows, macOS | Object graph with ten primary object types | Not in core; import add-on work in progress (reported) |
| RootsMagic (8+) | One SQLite file (`.rmtree`), schema documented by the community | Windows, macOS | Relational, lineage-linked with shared facts | Export unconfirmed; FamilySearch adoption list shows "TBD" |
| MacFamilyTree 10/11 | Core Data store in a package, CloudKit sync ("CloudTree") | macOS, iOS | Entity graph, closed and undocumented | Import and export per vendor |

### 1.2 Entity handling

| Area | Family Historian 7 | Family Tree Maker | Gramps | RootsMagic | MacFamilyTree |
| --- | --- | --- | --- | --- | --- |
| Person / family | `INDI` and `FAM` records; `FAM` has `HUSB`/`WIFE` slots (same-sex allowed) | Person plus couple relationship with type and status | `Person`, `Family` (father/mother handle, relationship type), `ChildRef` | `PersonTable`, `FamilyTable` (`FatherID`, `MotherID`), `ChildTable` | Persons and families as separate entities; same-sex partners supported |
| Parent-child type | `PEDI` per `FAMC` (one value for both parents) | Per parent (biological, adopted, step, foster, guardian, ...) | Per parent: `frel` / `mrel` on `ChildRef` (birth, adopted, stepchild, sponsored, foster, unknown, custom) | Per parent: `RelFather` / `RelMother` on `ChildTable` | Per child-family link (granularity unconfirmed) |
| Events / facts | "Facts" = GEDCOM events and attributes; custom events and custom attributes (`_ATTR`) | Facts with date, place, description; individual or shared couple facts | `Event` is a primary object, attached via `EventRef`; attributes are separate key/value pairs | `EventTable` with `OwnerType` (person/family); user-definable `FactTypeTable` | Person events, family events and facts as separate kinds |
| Witnesses / roles | Shared facts: `_SHAR` (record link) or `_SHAN` (name only), each with `ROLE` | No witness or role concept (as far as documented) | `EventRef.role` (primary, clergy, celebrant, aide, bride, groom, witness, family, informant, custom) | `WitnessTable` + `RoleTable`; a witness may be a tree person or a bare name | "Associated"/"influential" persons; event-level witness roles unconfirmed |
| Names | One `NAME` string per name, several names per person; "given name used" via `_USED` | Name fact with alternates; no structured surname parts beyond prefix/suffix (reported) | Several `Name` objects; several `Surname` parts each with prefix, origin, connector; call name, nick, group-as | `NameTable`: surname, given, prefix, suffix, nickname, type, primary flag, date | Several names per person with name parts |
| Dates | GEDCOM date grammar incl. phrases and quarter dates; sort date via `_SDATE` | Qualifiers (abt, bef, aft, bet) and dual years; no first-class alternative calendars (to our knowledge) | Quality (estimated, calculated) x modifier (before, after, about, range, span); seven calendars; dual-dated; new-year setting; text-only | Proprietary fixed-width date string plus numeric sort date | Qualified dates and ranges; calendar support unconfirmed |
| Places | Place records (`_PLAC`) matched to facts by exact text; lat/long, standardised name; separate address | Flat comma-separated name validated against an online gazetteer; hierarchy inferred from commas | Hierarchical `Place` with `placeref` (dated, several parents), typed, alternate names with language and date range | Two levels: place and "place details" (`MasterID`); lat/long, standardised and abbreviated name | Places with coordinates; "place details" and landmarks in v11 |
| Source / citation | Source records, optional templates (`_SRCT`, `_FIELD`); citations are per-fact links carrying fields | Source, reusable citation, optional templates, rating | `Repository` -> `Source` -> `Citation` (shareable), five confidence levels | Sources (free-form or template, fields stored as XML), reusable citations via `CitationLinkTable` | Sources with citation options; repository handling unconfirmed |
| Media | Media records referencing files; link-level frame (`_AREA`), caption, exclude flags | Media items with categories; linked to persons, facts, citations; referenced by path | `Media` by path (+ checksum); `MediaRef` with rectangle in percent | `MultimediaTable` + `MediaLinkTable` (primary flag; crop rectangle reported); referenced by path | Media stored inside the tree package |
| To-dos / research | Research Note records (`_RNOT`), named lists, flags; no task entity | Per-person task list with priority and category | Notes of type "To Do"/"Research" and tags; no task entity | Unified `TaskTable` (to-do, research log, correspondence) linkable to records | To-do entities and research assistant |

### 1.3 GEDCOM fidelity and vendor extensions

| Program | Native export | Extension tags seen in the wild | Notes for the importer |
| --- | --- | --- | --- |
| Family Historian | The working file itself (5.5.1); GEDCOM 7 / GEDZIP on demand | `_SHAR`, `_SHAN` (+ `ROLE`), `_PLAC` (place record and extra place fields), `_ATTR`, `_FLGS` (with `__PRIVATE`, `__REJECTED`, ...), `_USED`, `_SDATE`, `_AREA`, `_RNOT`, `_SRCT`, `_FIELD`, `_PCIT`, `_STAT`, `_SENT`, `_FMT`, `_LINK_*`, `_LIST`, `_UID` | Best-documented dialect. `_SHAR`/`_SHAN` map to event participants, `_USED` to the call name, `_PLAC` records to places, `_AREA` to a crop region. |
| Family Tree Maker | 5.5.1 | `_FREL` / `_MREL` under `FAM.CHIL`, `_PHOTO` (pointer to the primary photo), custom fact tags (`_MILT`, `_DCAUSE`, `_ELEC`, `_MDCL`, ...), Ancestry-derived `_APID`, `_MTTAG`, `_TREE`, `_META`; classic versions wrote generic fact slots `_FA1` ... `_FA13` | Description text and place can be conflated on facts; media paths are absolute. `_FREL`/`_MREL` values are words ("Natural", "Adopted", "Step", "Foster", ...). |
| Gramps | 5.5.1 (documented as lossy); Gramps XML is the lossless format | Writes `_FREL` / `_MREL` on `FAM.CHIL` for non-birth relations; reads common dialect tags such as `_MARNM`, `_AKA`, `_PRIM`, `_UID` (reported) | Event roles, several surnames, place hierarchy with dates and the fifth confidence level do not survive GEDCOM 5.5.1. |
| RootsMagic | 5.5.1 | `_SHAR` + `ROLE`, `_UID`, `_PRIM` (primary media / primary fact), `_SDATE`, `_TMPLT` (source templates), `_EVDEF` (fact type definitions), `_WEBTAG`, `_SUBQ`, `_BIBL`, `_PROOF` | Place details are exported separately from `PLAC` (as address-like data); template fields arrive as nested `_TMPLT` trees. |
| MacFamilyTree | 5.5.1 or 7 | `_`-prefixed tags for features without a GEDCOM equivalent (labels, to-dos, stories, ...); not publicly documented | Treat as opaque and preserve. |
| Cross-vendor | — | `_UID` (many programs; became `UID` in 7.0), `_MARNM` (married name; MyHeritage and others), `_PRIM` (primary media flag under `OBJE`; PAF/Legacy/RootsMagic lineage), `_AKA`, `_SDATE` | Map the well-known ones to native fields; everything else goes to `extensions`. |

Gramps XML specifics worth knowing for a future direct importer: `.gramps` is gzip-compressed XML, `.gpkg` a tar.gz of the XML plus media. Every object carries an internal `handle` and a user-visible `id` (`I0001`), a `change` timestamp and a `priv` flag. `eventref` has `role`; `childref` has `frel` / `mrel`; `placeref` and place names carry dates; dates appear as `dateval`, `daterange`, `datespan` or `datestr` with `quality`, `cformat`, `dualdated`, `newyear`; `citation` has `confidence` 0–4; `objref` may contain a `region` with corner coordinates in percent (0–100).

### 1.4 Weaknesses Urahn should avoid

| # | Weakness | Where it shows | Consequence |
| --- | --- | --- | --- |
| W1 | Gendered two-slot family (`HUSB`/`WIFE`, `FatherID`/`MotherID`) | FH, RootsMagic, GEDCOM itself | Same-sex and unknown-sex couples need workarounds; reports assume marriage. |
| W2 | One pedigree value for both parents | GEDCOM `PEDI`, FH | Step-parent families cannot be expressed; FTM, Gramps and RootsMagic invented `_FREL`/`_MREL`. |
| W3 | Events owned by one person or one family; witnesses bolted on | FTM (none), GEDCOM 5.5.1 (`ASSO` without event) | Godparents and witnesses are lost or become notes; no "all events this person attended". |
| W4 | Places as strings, or as a two-level structure | FH, FTM, RootsMagic | No historical names, no jurisdiction changes, renames by text matching, duplicate spellings. |
| W5 | Citations embedded per fact (copy and paste) | FH, GEDCOM, RootsMagic before v8 | One register entry cited for five facts is five diverging copies. |
| W6 | Media referenced by file-system path | FTM, RootsMagic, Gramps | Broken links after moving a tree; duplicates undetected; no portable archive. |
| W7 | Unknown tags dropped on import | Most importers | Round trips silently lose data; users cannot switch tools safely. |
| W8 | Opaque storage (blobs, XML-in-columns, proprietary date strings, custom collations, closed formats) | Gramps before 6.0, RootsMagic, MacFamilyTree, FTM | Third-party tooling, SQL queries and long-term archiving are hard. |
| W9 | Dates reduced to one sortable value, or original wording discarded | FTM, simple importers | "Tuesday after Easter 1712" or Julian dates are normalised away. |
| W10 | Name model built for "given + surname" | FH (single `NAME` string), FTM | Rufname, particles, married and religious names are flattened; phonetic search is weak. |
| W11 | Sync as an afterthought or tied to one vendor cloud | FTM (Ancestry), MacFamilyTree (iCloud), FH (single file) | No merge-friendly identity; row ids are local integers. |
| W12 | Research workflow outside the data (no tasks, or tasks not linked to records) | FH, Gramps | Open questions live in notes and cannot be filtered. |

## 2. GEDCOM 7.0 versus 5.5.1

### 2.1 Structural differences

| Topic | 5.5.1 | 7.0 | Importer / exporter consequence |
| --- | --- | --- | --- |
| Encoding | `HEAD.CHAR`: ANSEL, ASCII, UNICODE (UTF-16), UTF-8 | UTF-8 only; BOM recommended; `HEAD.CHAR` removed | Detect by BOM, then `HEAD.GEDC.VERS` and `HEAD.CHAR`; ship an ANSEL decoder; always write UTF-8. |
| Line length / `CONC` | Lines limited to 255 characters; `CONC` splits anywhere, `CONT` is a line break | No length limits; `CONC` removed (tag reserved); only `CONT` | On 5.5.1 import join `CONC` without adding a space; on 5.5.1 export split long values, never inside a multi-byte sequence. |
| `@` escaping | Every literal `@` is doubled | Only a leading `@` of a line value is doubled | Version-specific unescape; an unescaped inner `@` is normal in 7.0. |
| Notes | `NOTE` inline or pointer to a `NOTE` record | `NOTE` is always inline; shared notes are `SNOTE` records referenced by `SNOTE` pointers; both take `MIME` (`text/plain`, `text/html`), `LANG`, `TRAN` | Pointer-`NOTE` becomes `SNOTE` and back. |
| Null pointer | Not available | `@VOID@`, e.g. unknown partner or child placeholder, or `ASSO @VOID@` + `PHRASE` for a person without a record | Participant person must be optional when importing name-only witnesses. |
| Identifiers | `RIN`, `RFN`, `AFN`, `REFN`; `_UID` by convention | `REFN` (+`TYPE`), `UID` (UUID recommended, repeatable), `EXID` (+`TYPE` URI; omitting `TYPE` is deprecated); `RFN`/`AFN`/`RIN` removed | Map `_UID` to `UID`; external authority ids (e.g. GOV) are `EXID`. |
| Enumerations | Mostly free text, lower case (`PEDI adopted`, `RESN privacy`) | Closed upper-case sets, extendable via `_` values; `OTHER` should carry `PHRASE` | Normalise case on import; unknown values go to `OTHER` + `PHRASE`. |
| `PEDI` | `adopted`, `birth`, `foster`, `sealing` | `ADOPTED`, `BIRTH`, `FOSTER`, `SEALING`, `OTHER` | Still one value per `FAMC`, not per parent (see W2). |
| `ROLE` | Only inside a source citation (`SOUR.EVEN.ROLE`), free text | `CHIL`, `CLERGY`, `FATH`, `FRIEND`, `GODP`, `HUSB`, `MOTH`, `MULTIPLE`, `NGHBR`, `OFFICIATOR`, `PARENT`, `SPOU`, `WIFE`, `WITN`, `OTHER` | Urahn roles map to `GODP`, `WITN`, `OFFICIATOR`/`CLERGY`; the rest is `OTHER` + `PHRASE`. |
| `QUAY` | 0–3 | 0–3 as an enumeration ("no numeric meaning") | Unchanged. |
| `RESN` | One of `confidential`, `locked`, `privacy` | List of `CONFIDENTIAL`, `LOCKED`, `PRIVACY` | Parse as a comma-separated list. |
| `SEX` | `M`, `F`, `U` | `M`, `F`, `X`, `U` | Downgrade `X` to `U` plus an extension for 5.5.1. |
| `NAME.TYPE` | Free text (`aka`, `birth`, `immigrant`, `maiden`, `married`) | `AKA`, `BIRTH`, `IMMIGRANT`, `MAIDEN`, `MARRIED`, `PROFESSIONAL`, `OTHER` (+`PHRASE`) | Rufname has no standard tag; see section 3. |
| Associations | `INDI.ASSO` + `RELA` (free text), individual level only | `ASSO` + `ROLE` (+`PHRASE`) on individuals and inside every event (event detail) | Event-level `ASSO` is the standard form of `_SHAR`/`_SHAN`. |
| Non-events | Not available (`BIRT Y` only asserts occurrence) | `NO <event tag>` with optional `DATE` period, notes, citations | "Never married" or "no children before 1750" need a negation flag. |
| `PHRASE` | Date phrases inline (`INT 1 JAN 1700 (text)`, `(text)`); age keywords (`CHILD`, `INFANT`, `STILLBORN`) | `PHRASE` substructure on `DATE`, `AGE`, `ROLE`, `PEDI`, `MEDI`, `TYPE`, `HUSB`/`WIFE`/`CHIL`, ...; `INT` removed | Keep the original wording next to the machine value. |
| Translations | `FONE` / `ROMN` under names and places | `TRAN` (+`LANG`, for notes also `MIME`) under `NAME`, `PLAC`, `NOTE`, `TEXT`, `FILE` | `LANG` is BCP 47 in 7.0, a language name ("German") in 5.5.1. |
| Sort date | Vendor `_SDATE` | `SDATE` in event detail | Map `_SDATE` to `SDATE`. |
| Media records | `OBJE` with `FILE`, `FORM` (`jpg`, `tif`, ...) and `FORM.TYPE`; 5.5 allowed embedded `BLOB` | `OBJE` with one or more `FILE`; `FILE.FORM` is a media type (`image/jpeg`), optional `FORM.MEDI` (`AUDIO`, `BOOK`, `CARD`, `ELECTRONIC`, `FICHE`, `FILM`, `MAGAZINE`, `MANUSCRIPT`, `MAP`, `NEWSPAPER`, `PHOTO`, `TOMBSTONE`, `VIDEO`, `OTHER`) | Convert extension to media type and back. |
| Media links | `OBJE` pointer or inline; region only via vendor tags (`_AREA`, `_POSITION`, ...) | `OBJE` pointer with `CROP` (`TOP`, `LEFT`, `HEIGHT`, `WIDTH` in pixels) and `TITL` | Convert between pixels and Urahn's fractional rectangle using the stored image size. |
| Calendars | Escapes `@#DJULIAN@`, `@#DHEBREW@`, `@#DFRENCH R@`, `@#DROMAN@`, `@#DUNKNOWN@`; `B.C.`; dual year `1699/00` | Keywords `GREGORIAN`, `JULIAN`, `FRENCH_R`, `HEBREW` (plus `_` extensions); `BCE`; dual years removed (use `PHRASE`); calendar applies per date, not per range | Two date parsers and two serialisers over one `HistoricalDate`. |
| Extensions | Any `_TAG`, undocumented | `_TAG` documented in `HEAD.SCHMA` as `TAG _X <URI>`; extension enumeration values and calendars also start with `_` | Preserve `SCHMA` and re-emit it together with preserved `_` structures. |
| Packaging | Loose file plus paths | GEDZIP (`.gdz`): zip with the dataset as `gedcom.ged`; local `FILE` paths are relative zip entries (percent-escaped in the payload, not in the zip); URLs stay external | Read media straight from the archive into the content-addressed store. |
| Removed / changed | `SUBN`, `HEAD.GEDC.FORM`, `HEAD.CHAR`, `ROMN`/`FONE`, `RELA`, `BLOB` | Added `CREA` (creation date), `INIL`, `SNOTE`, `EXID`, `NO`, `SDATE`, `CROP`, `TRAN`, `PHRASE` | `CHAN`/`CREA` map to `updated_at` / `created_at`. |

### 2.2 Backward-compatibility traps

- **ANSEL.** Common in files from PAF-era and US software. Combining diacritics precede the base letter. Some files declare ANSEL or ASCII but contain Windows-1252 or UTF-8; sniff before trusting `HEAD.CHAR`.
- **Date escapes.** `@#DJULIAN@ 4 MAR 1699/00` combines a calendar escape, a dual year and, in a 5.5.1 file, doubled `@`. Tokenise the escape before unescaping `@@`.
- **255-character lines.** Real files exceed the limit and split `CONC` in the middle of words or after a trailing space. Join verbatim. Writers that re-wrap on export must not start a continuation line with whitespace (old readers trim it).
- **`_` tags.** In 5.5.1 they are undeclared and their meaning depends on `HEAD.SOUR`. The same tag differs between vendors (`_PRIM`, `_PLAC`, `_TYPE`). Dialect-specific mapping must be keyed on the producing program, with verbatim preservation as the default.
- **`PEDI`.** Lower case in 5.5.1, upper case in 7.0, absent in most files. Absence means "not stated", not "birth". Per-parent values exist only as `_FREL`/`_MREL` under `FAM.CHIL`.
- **`FAMC` / `ADOP`.** A child-family link is written twice (`INDI.FAMC` and `FAM.CHIL`) and the two sides can disagree; one side may be missing. Adoption is additionally an event: `ADOP` > `FAMC` > `ADOP HUSB|WIFE|BOTH`. A person may have several `FAMC` (birth and adoptive families).
- **Notes.** A 5.5.1 `NOTE @N1@` is a pointer, `NOTE text` is inline, and `0 @N1@ NOTE text` is a record; 7.0 separates these as `SNOTE`.
- **Xrefs.** Not stable across exports and only unique within a file. Keep them for round trips (`gedcom_xref`), never use them as identity; use `UID`/`_UID` for matching.
- **Empty and repeated structures.** `DEAT Y`, an empty `BIRT`, several `BIRT` (first is preferred), several `NAME` (first is preferred): order carries meaning and must be preserved.
- **Age and language values.** 5.5.1 ages use keywords and `<`/`>`; languages are English names. Both need a lookup when up-converting.

## 3. Decisions for Urahn

Paths are relative to `packages/core/src/schema/`. "Avoids" refers to the weakness table in 1.4.

| Requirement | Tables / columns | Rationale | Avoids |
| --- | --- | --- | --- |
| Persons | `people.ts` `persons`: `sex` (`M`/`F`/`X`/`U`, the GEDCOM 7 set), `is_living` (nullable = unknown), `is_private`, `uid`, `gedcom_xref`, `primary_media_id` | The person row holds identity and privacy only; everything biographical is a name, an event or a link. Three-state `is_living` lets export privacy rules distinguish "unknown" from "dead". | W8 |
| Name variants, Rufname | `person_names`: `type` (`birth`, `married`, `call`, `aka`, `nobility`, `religious`, `immigrant`, `variant`, `other`), `is_primary`, `sort_order`, `prefix`, `given`, `call_name`, `nickname`, `surname_prefix`, `surname`, `suffix`, `language`, `date_value` | Any number of typed names per person. `call_name` stores the Rufname as its own field instead of markup inside `given` (FH needs `_USED`, GEDCOM has no tag). Particles are separate so "von" does not break sorting. `language` and `date_value` cover historical and foreign spellings. | W10 |
| Phonetic keys | `person_names`: `soundex_surname`, `cologne_surname`, `soundex_given`, `cologne_given`; indexes on `surname`, `cologne_surname`, `soundex_surname` | Kölner Phonetik fits German spelling variation (Meier/Mayer/Meyr) better than Soundex; both are precomputed so duplicate search and fuzzy lookup are indexed equality queries. | W10 |
| Unions as first-class entities | `families` (`type`: `marriage`, `civil_union`, `partnership`, `unmarried`, `unknown`; `uid`, `gedcom_xref`), `family_partners` (`family_id`, `person_id`, `slot` 1 or 2) | A union exists without children and without a marriage event. Partners are rows with a neutral `slot`, not gendered columns; `HUSB`/`WIFE` are derived from `sex` on export. The union type is data, not inferred from a `MARR` event. | W1 |
| Per-parent relation types | `family_children`: `relation_to_partner1`, `relation_to_partner2` (`biological`, `adopted`, `foster`, `step`, `guardian`, `unknown`), `sort_order`, unique (`family_id`, `child_id`) | One value per parent, as FTM, Gramps and RootsMagic model it. Exports to `PEDI` when both agree and to `_FREL`/`_MREL` otherwise. A child can be in several families. | W2 |
| Event- and role-centric model | `events.ts` `events`: `type` (25 built-ins incl. attributes, else `custom` + `custom_label`), `family_id`, date columns, `place_id`, `value`, `description`, `cause`, `is_primary`, `sort_order`; `event_participants`: `event_id`, `person_id`, `role` (`principal`, `godparent`, `witness`, `officiant`, `informant`, `midwife`, `other`), `role_detail`, `note`, `sort_order` | Events are independent rows; persons take part through participant rows, so a baptism has one principal and any number of godparents, and "everything this person attended" is one indexed query. Maps to GEDCOM 7 event-level `ASSO`+`ROLE` and to `_SHAR` in 5.5.1. Attributes (occupation, religion) share the table through `value`, as GEDCOM does. | W3 |
| HistoricalDate | `columns.ts` `dateColumns()`: `date_value` (canonical string), `date_sort_min`, `date_sort_max` (Julian Day Numbers); used by `events`, `place_names`, `citations`, `media_items`; `person_names.date_value` (string only) | The canonical string keeps qualifier, range, calendar and wording; the two JDN bounds give calendar-independent sorting, range overlap and age arithmetic in plain SQL (`events_sort_idx`). No proprietary encoding. | W9, W8 |
| Hierarchical places, historical names, GOV | `places`: `parent_id`, `name`, `type` (`building` ... `country`), `lat`, `lng`, `gov_id`; `place_names`: `place_id`, `name`, `language`, date columns | A place is an entity referenced by id (`events.place_id`), so renaming never touches events. Arbitrary depth via `parent_id`. `place_names` holds dated and foreign-language names (Breslau/Wrocław). `gov_id` anchors the place in the Geschichtliches Ortsverzeichnis and exports as `EXID`. | W4 |
| Repository → source → citation, QUAY, transcription | `evidence.ts` `repositories`; `sources` (`repository_id`, `title`, `abbreviation`, `author`, `publication`, `call_number`, `type`, `text`, `note`); `citations` (`source_id`, `page`, date columns, `transcription`, `transcription_status`, `quality`, `url`, `note`); `citation_links` (`citation_id`, `target_kind`, `target_id`) | Three levels as in GEDCOM and Gramps. A citation is one finding in a source and is linked to any number of targets (`TARGET_KINDS`: person, name, family, family_child, event, place, source, citation, media, repository), so a register entry is entered once. `quality` is QUAY 0–3 unchanged. `transcription_status` (`manual`, `ai_draft`, `verified`) keeps machine drafts distinguishable from checked text. | W5 |
| Content-addressed media, thumbnails, crop regions | `media_items`: `sha256`, `file_extension`, `mime_type`, `original_name`, `byte_size`, `width`, `height`, `title`, `description`, date columns, `thumbnail_data_url`, `transcription`, `transcription_status`, `derived_from_id`, `derivative_kind`; `media_links`: `media_id`, `target_kind`, `target_id`, `crop_rect`, `caption`, `sort_order` | Files live at `media/<2 hex>/<sha256>.<ext>`; identity is the content, so imports deduplicate and archives are portable. The thumbnail is a data URL in the row (D-05). `crop_rect` is on the link, in fractions of the image, so one scan serves many persons; it converts to GEDCOM 7 `CROP` pixels using `width`/`height`. | W6 |
| Full-text search | FTS5 virtual table `search_index` (`kind`, `entity_id`, `title`, `body`; `unicode61 remove_diacritics 2`, prefix 2/3), created in `db/migrations.generated.ts` | Maintained by repository code, not triggers, because a document spans several tables (D-06). Diacritic folding and prefix search suit name lookup; phonetic keys cover what FTS cannot. | W8 |
| Lossless extension preservation | `columns.ts` `extensionsColumn()` (`extensions`, JSON `GedcomExtensionNode[]`: `tag`, `value`, `pointer`, `children`) on `persons`, `person_names`, `families`, `family_children`, `places`, `events`, `repositories`, `sources`, `citations`, `research_notes`, `media_items`; `gedcom_xref` on records; `tree_meta` for the header | Unknown and vendor substructures are stored as a tree next to the row they belonged to and written back on export. Header data (`HEAD`, `SCHMA`, submitter) goes to `tree_meta`. | W7 |
| Research workflow | `research_notes` (`target_kind`, `target_id`, `body`). Tasks were built and retired again (D-37). | Notes are rows linked to any record. | W12 |
| Sync readiness | `columns.ts` `baseColumns()`: `id` (UUIDv7 text), `created_at`, `updated_at` (ms), `deleted_at` (soft delete) on every domain table; `system.ts` `change_log`: `id`, `at`, `transaction_id`, `table_name`, `entity_id`, `operation` (`insert`, `update`, `delete`, `restore`), `before` (JSON) | Ids are globally unique and time-ordered, so rows created offline on two devices never collide. Soft delete leaves tombstones a sync engine needs. The append-only log groups rows per user action (undo today, change feed later). Writes are one atomic batch (ADR 001). | W11 |
| Open storage | Plain SQLite, typed columns, enumerations as readable text, JSON only for `extensions`, `crop_rect` and `change_log.before` | The file can be queried with any SQLite tool; no blobs, no custom collation (ADR 001 restricts port values to string, number, null). | W8 |

Mapping notes for the GEDCOM layer:

- `_SHAR`/`_SHAN` (5.5.1) and event-level `ASSO` (7.0) both become `event_participants` rows; `ROLE` maps to `role`, anything else to `other` + `role_detail`.
- `_FREL`/`_MREL` map to `relation_to_partner1/2` according to which partner occupies which slot; `PEDI` sets both.
- `_UID` and `UID` map to `uid`; `_MARNM` becomes a `person_names` row of type `married`; `_USED` becomes `call_name`; `_PHOTO` and `_PRIM` set `persons.primary_media_id`.
- `_PLAC` records (FH) and `PLAC` strings are resolved into `places` rows; jurisdiction levels become the `parent_id` chain.
- Tags with no mapping stay in `extensions` on the nearest row.

## 4. Known gaps / later

| Out of MVP | Why later | Room in the schema |
| --- | --- | --- |
| Map / GIS views | Needs tiles, geocoding, historical boundaries | `places.lat` / `lng`, `gov_id` and the `parent_id` hierarchy are already stored; boundary geometry can be a new table keyed by `place_id`. |
| Image editing | Platform-specific pixel work | `media_items.derived_from_id` + `derivative_kind` link an enhanced copy to its original; `MediaDerivativeAdapter.derive` is the port. Originals are immutable because they are content-addressed. |
| OCR / HTR | Model choice and quality control | `transcription` + `transcription_status` (`ai_draft` → `verified`) on `citations` and `media_items`; region-level text can reuse `media_links.crop_rect`. |
| Cloud sync | Needs a server, auth and conflict policy | UUIDv7 ids, `updated_at`, `deleted_at` tombstones and `change_log` on the data side; content-addressed media sync by hash. |
| Book generator | Layout engine and templates | Reads the in-memory `TreeSnapshot` (D-07); narrative text can come from `research_notes` and `events.description`. No schema change expected. |
| LDS ordinances | Niche for the target audience | `BAPL`, `CONL`, `ENDL`, `SLGC`, `SLGS`, `INIL` are preserved in `extensions` on person/family and survive a round trip; they can later become `events` types. |
| DNA | Separate domain (kits, matches, segments) | Would be new tables referencing `persons.id`; vendor tags such as `_DNA` are preserved in `extensions` meanwhile. |
| Source templates | Evidence-Explained-style templates are US-centric | `sources.type` gives a coarse classification; `_TMPLT`/`_SRCT`/`_FIELD` trees are preserved in `sources.extensions` / `citations.extensions`. |
| Direct vendor import | Gramps XML and RootsMagic SQLite are documented | The event/role, per-parent relation and place-hierarchy model is a superset of what those formats carry, so a direct importer loses less than a GEDCOM detour. |
