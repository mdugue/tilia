# Glossary

One word per concept, in German and English. German leads; English is written fresh, not translated word for word. Spanish, French and Portuguese follow the same concepts. Locale files: `packages/ui/src/i18n/locales/{de,en,es,fr,pt}`, plus the check messages in `packages/core/src/sanity`.

| Concept | Deutsch | English | Note |
| --- | --- | --- | --- |
| Individual | Person, Personen | person, people | Never "persons". |
| Parents and their children | Familie | family | The record that holds partners, children and family events. |
| The couple inside a family | Partnerschaft | partnership | Types: Ehe, eingetragene Partnerschaft, Lebensgemeinschaft (domestic partnership). "Verbindung" / "union" is still used for the other couples a partner was in ("Weitere Verbindungen" / "Other unions") and for the families register's filter ("Art der Verbindung" / "Kind of union"). |
| One of the couple | Partner | partner | Generic form, no "Partner(in)". |
| Reference between two records | Verknüpfung, verknüpfen | link | Media to person, citation to event, child to family. |
| Remove a record | löschen | delete | The record is gone (the change history can bring it back). |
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
| First-start welcome | Willkommen | welcome | A dialog over the app (a sheet on a phone), titled "Schön, dass du da bist" / "Good to have you here". |
| The tree page | Stammbaum | family tree | Only the view, not the data. One page with four kinds: Baum, Fächer, Ahnentafel, Umfeld (tree, fan, pedigree, associates). "Ahnen" is not used. |
| The people around a person who are not close family | Umfeld | associates | Godparents, witnesses, friends, neighbours (the FAN principle). A section of the profile and a kind of tree. |
| The page of a person | Profil | profile | "Profil anzeigen" / "View profile". "öffnen" / "open" is for projects, folders, files and websites. |
| Figures about the whole tree | Zahlen, "Familie in Zahlen" | figures, "The family in figures" | The section is "Zahlen" / "Figures"; its page title is "Familie in Zahlen". |
| Numbering of ancestors | Kekulé-Nr. | Sosa no. | Domain term, kept. |
| Same ancestor several times | Ahnenschwund | pedigree collapse | Domain term, kept. |
| Relationship view | Verwandtschaft | kinship | "Beziehung" is not used; kinship terms come from core and never change. |
| The person a project starts with | Startperson | home person | Stored per project, set in the person menu or in settings. |
| The person a view is drawn around | Ausgangsperson | root person | Temporary, per view. Replaces "Proband" and "Fokusperson". |
| A named part of the family that begins with one person | Linie | branch | The founder carries the name ("Begründet die Linie Dresden"); membership follows from descent. Not "Stamm" (the whole family) and not "Zweig". In code `lineage`, since `branch` is what a tree opens and closes. |
| Consistency check | Prüfung | checks | Replaces "Plausibilitätsprüfung". |
| Duplicate | Duplikat | duplicates | A record that is there twice. The action is "Zusammenführen", the other answer "Verschiedene Orte" (Quellen, Personen …). |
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
- Confirmations ask with the record's name and say in one or two short sentences what else changes and what stays. They do not mention undo (AGENTS.md, "Questions").
- Empty states and errors say what to do next. Toasts are one to three words.
- No "wurde …", no "erfolgreich", no "bitte", no exclamation marks.
- Typography: "…" (German with a space before it, English without), „…“ and “…”, en dash for ranges and asides, a non-breaking space before units and inside "z. B.", "Nr. 17", "S. 42".
- Findings state what the data says ("ist eingetragen", "liegt vor"), not what the user did wrong.
