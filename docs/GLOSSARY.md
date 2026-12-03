# Glossary

One word per concept, in both languages. German leads; English is written fresh, not translated word for word. Locale files: `packages/ui/src/i18n/locales/{de,en}`, plus the check messages in `packages/core/src/sanity`.

| Concept | Deutsch | English | Note |
| --- | --- | --- | --- |
| Individual | Person, Personen | person, people | Never "persons". |
| Parents and their children | Familie | family | The record that holds partners, children and family events. |
| The couple inside a family | Partnerschaft | partnership | Replaces "Verbindung" / "union". Types: Ehe, eingetragene Partnerschaft, Lebensgemeinschaft (domestic partnership). |
| One of the couple | Partner | partner | Generic form, no "Partner(in)". |
| Reference between two records | Verknüpfung, verknüpfen | link | Media to person, citation to event, child to family. |
| Remove a record | löschen | delete | The record is gone (undo brings it back). |
| Remove a link or list entry | entfernen | remove | The record stays. Replaces "lösen" / "detach". |
| Anything dated in a life | Ereignis | event | Birth, marriage, occupation, residence … |
| Birth, baptism, death, burial | Lebensdaten | birth and death | The short block at the top of a person. Not a synonym for "Ereignisse". |
| Chronological list of events | Lebenslauf | timeline |  |
| The whole document | Quelle | source | A church book, a register, a letter, a website. |
| One entry in a source | Beleg | citation | What you attach to a person, event or name. Explained once in the citation dialog and in the empty sources view. |
| Where in the source | Fundstelle | page or entry |  |
| How far a citation can be trusted | Verlässlichkeit | reliability | Replaces "Qualität". |
| Copy of the wording | Abschrift | transcription | Same word for citations and media. |
| Where sources are kept | Archiv | archive | Also parish office, library, private collection. Never "repository". |
| Location | Ort | place | Hierarchy via "Liegt in" / "Located in". |
| Files attached to records | Medien (ein Medium) | media (a media item) | The single file in actions is "Datei" / "file". |
| Converted video that plays everywhere | Abspielkopie | playback copy | The original is never changed; say so. |
| One genealogy database | Projekt | project | Replaces "Baum" for the data ("im Projekt", not "im Baum"). |
| Exported project | Projektdatei (.urahn-Datei) | project file (.urahn file) | Not "Archiv", which means the place where sources are kept. |
| Write a project file as a backup | Sicherungskopie speichern, Sicherung | save a backup, backup | The one place where "sichern" is right: it makes a copy, it does not persist changes. |
| First-start page | Einführung | introduction | Title on the page itself: "Willkommen bei Urahn" / "Welcome to Urahn". |
| Graph view | Stammbaum | family tree | Only the view, not the data. |
| Ancestor view | Vorfahren | ancestors | Layouts inside it: Fächer, Ahnentafel, Liste (fan, pedigree, list). "Ahnen" is not used. |
| Numbering of ancestors | Kekulé-Nr. | Sosa no. | Domain term, kept. |
| Same ancestor several times | Ahnenschwund | pedigree collapse | Domain term, kept. |
| Relationship view | Verwandtschaft | kinship | "Beziehung" is not used; kinship terms come from core and never change. |
| The person a project starts with | Startperson | home person | Stored per project, set in the person menu or in settings. |
| The person a view is drawn around | Ausgangsperson | root person | Temporary, per view. Replaces "Proband" and "Fokusperson". |
| A named part of the family that begins with one person | Linie | branch | The founder carries the name ("Begründet die Linie Dresden"); membership follows from descent. Not "Stamm" (the whole family) and not "Zweig". In code `lineage`, since `branch` is what a tree opens and closes. |
| Consistency check | Prüfung | checks | Replaces "Plausibilitätsprüfung". |
| One result of the check | Hinweis | finding | Never "Fehler". |
| Levels of a finding | Widerspruch, Auffälligkeit, Anregung | conflict, unusual, suggestion | Impossible, unlikely, worth a look. Missing citations are always an Anregung. |
| Limits used by the check | Grenzwerte | thresholds |  |
| Hide a finding | ausblenden, wieder einblenden | hide, show again | Replaces "ignorieren". |
| Persist changes | speichern | save | Not "sichern" (macOS menus excepted). |
| Make something new | hinzufügen, "Neue Person" | add, "New person" | Submit button of a "new" dialog: Erstellen / Create. Not "anlegen", not "erfassen". |
| Reveal something | zeigen | show | "Im Stammbaum zeigen", "Alle zeigen". |
| Bring data in or out | importieren, exportieren | import, export |  |

## Style

- German addresses the user as "du". Sentence case in both languages; native menus follow macOS (German: Ablage, Bearbeiten, Darstellung, Fenster; English: Title Case).
- Buttons and menu items are verbs that say what happens. Dialog titles ask the question or name the object.
- Confirmations say what is deleted, what stays, and end with "Das lässt sich rückgängig machen." / "You can undo this." when that is true.
- Empty states and errors say what to do next. Toasts are one to three words.
- No "wurde …", no "erfolgreich", no "bitte", no exclamation marks.
- Typography: "…" (German with a space before it, English without), „…“ and “…”, en dash for ranges and asides, a non-breaking space before units and inside "z. B.", "Nr. 17", "S. 42".
- Findings state what the data says ("ist eingetragen", "liegt vor"), not what the user did wrong.
