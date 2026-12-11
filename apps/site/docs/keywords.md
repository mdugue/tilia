# Search terms

What people type when they could use Urahn, which page answers it, and how the words are placed. Collected in December 2026 from Google's autocomplete (google.de, google.co.uk), a look at what ranks today, and the questions in genealogy forums. There is no search volume data yet: once Google Search Console runs for urahn.app, its queries replace the guesswork here.

Write with the `writing-site-texts` skill (`.claude/skills/writing-site-texts`).

## How a term is placed

- One page, one main term. The main term stands in the `<title>`, in the `h1` (as the question or the plain phrase people type), in the first sentence of the lead and in the meta description. Once each is enough.
- Related terms go where they belong naturally: a heading for a sub-question, an FAQ question, the alt text of a picture that really shows it, a link text from another page.
- Link texts name the page's term ("Stammbaum aus Ancestry exportieren"), never "hier" or "mehr".
- The address carries the main term in German or English, without stop words or years.
- No term twice on a page only for the search engine. No hidden text, no keyword lists in the footer.
- A term that needs a new page goes to the candidates at the end, not into an unrelated page.

## German

### Programs and software (comparison of local programs)

Page: `/ratgeber/stammbaum-programme-ohne-cloud/`

| Term | Notes |
| --- | --- |
| stammbaum programm | main term; autocomplete adds "kostenlos", "für pc", "mac", "vergleich", "open source", "offline", "linux", "windows" |
| stammbaum programm vergleich | title and h1 |
| stammbaum software | autocomplete adds "kostenlos", "kaufen", "mac", "offline", "linux", "gramps", "open source", "windows 10", "test" |
| ahnenforschung programm | adds "kostenlos", "test", "mac", "programme vergleich", "welches programm", "bestes programm", "übersicht" |
| genealogie programme | adds "freeware", "kostenlos", "vergleich", "mac", "test", "linux" |
| stammbaum programm offline / ohne cloud | the angle of the page; nobody else ranks for it |
| stammbaum programm mac, stammbaum mac | MacFamilyTree and Urahn |
| stammbaum app | adds "kostenlos", "android", "ios", "mac", "vergleich", "windows" |
| gramps, ahnenblatt, macfamilytree, rootsmagic, webtrees | names in the comparison; "ahnenblatt erfahrungen" and "gramps deutsch" are candidates for a later page |

### Online portals (comparison of online family tree sites)

Page: `/ratgeber/online-stammbaum-vergleich/`

| Term | Notes |
| --- | --- |
| stammbaum online | adds "erstellen", "kostenlos", "erstellen ohne anmeldung", "einsehen" |
| ahnenforschung online | adds "kostenlos", "ohne anmeldung", "österreich", "datenbank" |
| ancestry kosten, ancestry erfahrungen, ancestry seriös | prices and facts in the comparison |
| myheritage kosten, myheritage erfahrungen, myheritage kündigen, myheritage seriös | same |
| familysearch, geneanet, wikitree | names in the comparison |
| ancestry alternative, myheritage alternative | link text to the local comparison |

### GEDCOM (guide "GEDCOM-Datei öffnen")

Page: `/ratgeber/gedcom-datei-oeffnen/`

| Term | Notes |
| --- | --- |
| gedcom datei öffnen | main term |
| gedcom datei | adds "öffnen", "erstellen", "bearbeiten", "in pdf umwandeln", "in excel", "drucken", "zusammenführen" |
| gedcom viewer, gedcom viewer online | own page, see below |
| was ist gedcom, gedcom format | section "Was ist eine GEDCOM-Datei?" |
| .ged datei | in the lead |
| gedzip, .gdz | section on pictures |

### GEDCOM viewer (explainer)

Page: `/ratgeber/gedcom-viewer-online/`

| Term | Notes |
| --- | --- |
| gedcom viewer online | main term; in the description and the lead |
| gedcom datei online ansehen, ohne upload | title |
| ged datei anzeigen | the views, one section each |

### Kinship (explainer)

Page: `/ratgeber/verwandtschaftsgrade/`

| Term | Notes |
| --- | --- |
| verwandtschaftsgrad berechnen, verwandtschaftsgrade tabelle | main term; title, lead, the two tables |
| cousin 2. grades, großcousin | a heading of its own |
| kind vom cousin, neffe 2. grades | a heading of its own |
| schwager verwandt, verschwägert | a heading of its own |

### Ahnentafel (explainer)

Page: `/ratgeber/ahnentafel/`

| Term                                   | Notes                |
| -------------------------------------- | -------------------- |
| ahnentafel, was ist eine ahnentafel    | main term            |
| ahnentafel nummerierung, kekule nummer | heading and table    |
| ahnenschwund                           | a heading of its own |
| ahnentafel oder stammbaum              | a heading of its own |

### Getting started (guide)

Page: `/ratgeber/ahnenforschung-anfangen/`

| Term | Notes |
| --- | --- |
| ahnenforschung anfangen, ahnenforschung für anfänger | main term |
| standesamt urkunde vorfahren, personenstandsregister archiv | steps with § 62 and § 5 PStG |
| kirchenbücher online, matricula, archion | step on church books, prices dated |

### Moving away from a portal (export guides)

Pages: `/ratgeber/stammbaum-aus-ancestry-exportieren/`, `/ratgeber/stammbaum-aus-myheritage-exportieren/`

| Term | Notes |
| --- | --- |
| ancestry stammbaum exportieren, ancestry gedcom export | main term of the Ancestry guide |
| myheritage stammbaum exportieren, myheritage gedcom | main term of the MyHeritage guide |
| myheritage kündigen stammbaum behalten | section in the MyHeritage guide |
| ancestry kündigen stammbaum | section in the Ancestry guide |

### Moving from another program (switcher guides)

Pages: `/ratgeber/ahnenblatt-fuer-mac/`, `/ratgeber/macfamilytree-fuer-windows/`. Terms from Google's autocomplete (google.de, 9 December 2026).

| Term | Notes |
| --- | --- |
| ahnenblatt mac, ahnenblatt für mac, ahnenblatt für apple | main term of the Ahnenblatt guide; title as the question |
| ahnenblatt ipad, ahnenblatt app | not answered yet; the lead says Windows only |
| ahnenblatt gedcom export | the first step |
| macfamilytree windows, macfamilytree for windows, macstammbaum für windows | main term of the MacFamilyTree guide |
| macstammbaum | in the lead, as the German name |

### Lexicon (all terms on one page)

Page: `/lexikon/` (English `/en/glossary/`). Every term has an anchor of its own (`/lexikon/#proband`) and is marked up as a `DefinedTerm`, so a search engine or an AI answer can quote and link the one entry. Texts in `src/content/glossary-de.ts` and `glossary-en.ts`, links between terms and to longer pages in `src/glossary.ts`.

| Term | Notes |
| --- | --- |
| ahnenforschung begriffe, genealogie begriffe, genealogie glossar, ahnenforschung lexikon | main term; title and description |
| was ist ein proband, proband ahnenforschung | an entry; also „Startperson“, the word of the app |
| ahnenpass, ortsfamilienbuch, familienstammbuch | entries; also searched in English by people with German ancestors |
| kirchenbuch latein, natus baptizatus copulati | entry „Latein im Kirchenbuch“ |
| toter punkt ahnenforschung | an entry |
| fan club genealogie, umfeld | an entry; names the „Umfeld“ of the app |
| uneheliches kind kirchenbuch, legitimiert | an entry |
| julianischer kalender umrechnen | entry „Gregorianischer Kalender“ |

A term that is searched often and needs a picture or a table gets a page of its own, and the lexicon links to it under „Ausführlich“. Pages that exist: Verwandtschaftsgrade (Cousin 2. Grades, Großonkel, Seitenlinie, Schwägerschaft), Ahnentafel (Kekulé-Nummer, Ahnenschwund, Ahnenliste), GEDCOM-Datei öffnen (GEDCOM, GEDZIP), Ahnenforschung anfangen.

### Term pages (below the lexicon)

Twelve terms that people search for most have a page of their own under `/lexikon/<slug>/` (English `/en/glossary/<slug>/`), chosen in December 2026 from Google suggestions and Wikipedia page views. Ids in `TERM_PAGE_IDS` (`src/content/types.ts`), texts in `src/content/term-pages-de.ts` and `-en.ts`, page in `src/pages/term-page.ts`. Each is an Article about the term's `DefinedTerm`, with breadcrumbs and `sameAs` to Wikipedia where checked (`GLOSSARY_SAME_AS` in `src/glossary.ts`).

| Page | Search terms |
| --- | --- |
| Kurrentschrift lesen (writer and alphabet) | kurrentschrift lesen, kurrentschrift alphabet, kurrentschrift übersetzen, sütterlin lesen; read old german handwriting |
| Julianischer und gregorianischer Kalender (converter) | julianischer kalender umrechnen, julianischer kalender; julian to gregorian date |
| Kirchenbücher online (Latin table) | kirchenbuch online, kirchenbücher online einsehen, kirchenbuch latein; german church records online |
| Personenstandsregister einsehen | personenstandsregister einsehen, geburtsurkunde vorfahren, standesamt archiv; german civil registration |
| Ahnenpass | ahnenpass, ariernachweis ahnenforschung |
| Familienstammbuch | familienstammbuch, familienstammbuch beantragen, familienstammbuch verloren |
| Ortsfamilienbuch | ortsfamilienbuch, ortsfamilienbuch online |
| Passagierlisten von Auswanderern | passagierlisten hamburg, passagierlisten bremen, passagierlisten einsehen; german emigrant passenger lists |
| Volkszählung 1939 | volkszählung 1939, ergänzungskarten 1939; german census 1939 |
| DNA-Test für die Ahnenforschung (cM table) | dna test ahnenforschung, centimorgan tabelle; dna test genealogy |
| Stammbaum, Ahnentafel und Stammtafel | unterschied stammbaum ahnentafel, stammtafel; family tree vs pedigree chart |
| Toter Punkt in der Ahnenforschung | toter punkt ahnenforschung; brick wall genealogy |

Candidates are in the list at the end.

### The product (home, FAQ)

| Term | Page |
| --- | --- |
| familienforschung, ahnenforschung software | home: title and lead |
| stammbaum erstellen, stammbaum erstellen ohne anmeldung | home and FAQ; the web app needs no account |
| stammbaum ohne cloud, stammbaum datenschutz | home, local comparison |
| ahnentafel erstellen | home (Ahnentafel view) and `/ratgeber/ahnentafel/`; a printable template is still a candidate |
| verwandtschaftsgrad, cousin 2. grades | `/ratgeber/verwandtschaftsgrade/` |

## English

| Term | Page |
| --- | --- |
| family tree software (free, for mac, for windows, offline) | `/en/guides/family-tree-software-without-cloud/` |
| genealogy software (free, mac, windows, linux, reviews) | same |
| ancestry alternatives, myheritage alternatives | `/en/guides/online-family-tree-sites-compared/` |
| ancestry cost, myheritage cost | same |
| gedcom file, open gedcom file, gedcom viewer, gedcom reader | `/en/guides/open-gedcom-file/` |
| export family tree from ancestry, ancestry gedcom export | `/en/guides/export-family-tree-from-ancestry/` |
| export gedcom from myheritage | `/en/guides/export-family-tree-from-myheritage/` |
| gedcom viewer online | `/en/guides/gedcom-viewer-online/` |
| second cousin, once removed, cousin chart | `/en/guides/cousin-relationships/` |
| ahnentafel, ahnentafel numbering, pedigree collapse | `/en/guides/ahnentafel-numbering/` |
| german genealogy, research german ancestors, german church records | `/en/guides/research-german-ancestors/` |
| ahnenblatt mac, ahnenblatt for mac | `/en/guides/ahnenblatt-for-mac/` |
| genealogy terms, genealogy glossary, proband genealogy, pedigree collapse, second cousin, ahnenpass, ortsfamilienbuch, genealogical proof standard | `/en/glossary/`, one anchor per term |
| macfamilytree for windows, macfamilytree windows | `/en/guides/macfamilytree-for-windows/` |

## Page candidates

In the order they are worth building. Each answers a question that is asked often and that Urahn can answer better than a portal can.

Built in December 2026: GEDCOM-Viewer online, Verwandtschaftsgrade (table; the calculator stays in the app), Ahnentafel (explainer), Ahnenforschung für Anfänger. What is left:

1. **A calculator on the Verwandtschaftsgrade page itself**, built on Urahn's own kinship terms (`packages/core/src/kinship`), in all five languages of the app.
2. **Ahnentafel-Vorlage zum Ausdrucken** ("ahnentafel vorlage pdf", "stammbaum vorlage zum ausfüllen"). A free PDF, made by Urahn's own chart code; pages people link to.
3. **Sütterlin lesen** as a page of its own, if "sütterlin" keeps outnumbering "kurrent" in searches; the Kurrent page answers it for now.
4. **Regional guides** ("ahnenforschung ostpreußen", "schlesien", "sachsen"): archives, church records and where they went after 1945. Needs research and should be signed.
5. **MyHeritage kündigen, Stammbaum behalten**: export first, then cancel, with the order of steps.
6. **Programs one by one** ("ahnenblatt erfahrungen", "gramps anleitung deutsch"), only where we have real experience to add. Switcher guides for Ahnenblatt and MacFamilyTree exist since December 2026; Family Tree Maker, Gramps and Der Ahnenforscher follow once real exports from testers have been imported.

Further terms that may deserve a page: **Latein im Kirchenbuch** with abbreviations (now a table on „Kirchenbücher online“), **Adressbuch**, **Pate**. Listicles that link into the lexicon, such as the kinship terms people mix up, come after these.

A page in Spanish, French and Portuguese follows once the German and English ones have shown which topics are found.
