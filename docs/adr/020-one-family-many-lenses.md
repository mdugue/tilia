# ADR 020 — One family, many lenses

**Status:** accepted · 2026-12-24 · replaces ADR 007 (navigation model), whose still valid parts are repeated here

**Context.** "Personen", "Familien" and "Stammbaum" were three sections, each with its own search, filters and person, though all of them show the same persons. ADR 007 kept them apart on purpose: opening a person in one place was not to change another. The price was that a question could not be carried on: who was found in the list had to be looked for again in the tree and on the map. Manuel wanted one integrated concept, built in full.

**Decision.**

- **One section, "Familie"** (`views/family`, `#/family/<lens>/<person>`). It is seen in four ways: list, tree, map, time. Families are a grouping of the list. The sidebar leads to the lens looked through last.
- **Everybody comes first; nobody is chosen by the app.** List, tree, map and time show the whole family until somebody is chosen (D-175). The home person never takes that place by itself: in a large tree it is a stranger to whoever looks.
- **The tree has five forms** (one tree since D-177, one drawing since ADR 021): the whole family, and around a person the relatives, the ancestors, their fan and the Umfeld. The last three mean nothing without a person, so they ask "Um wen soll es gehen?" where the picture will stand.
- **Three things are shared and go along:** the search with its filters, the chosen person, and the year.
- **A lens that shows everybody leaves out** who does not match (list, map, time). **A picture around a person keeps them, pale**, and says how many who match are in it and how many are not: a tree with holes would be a wrong tree.
- **The chosen person** stands in the header of every lens, with a cross that leads back to everybody. The choice ends with the session. The home person is untouched. In the list a row opens the profile; in a picture a press puts the person in the centre. Nobody is recentred by a filter.
- **The filter of the family ends with the session.** A tree half pale because of last week's filter looks broken. Other registers keep theirs.
- **The whole family is one picture** (`views/everyone`): the net of the poster "Alle". Up to 150 persons it opens at its top, large enough to read; a larger family fits the screen as dots. The map uses the same dots where a place has more than twelve persons.
- **The time** (`views/time`) gives each life a row of its own, as long as it was, a generation under the other as seen from the chosen person (by birth, in steps of 50 or 25 years, while nobody is chosen), whose own years stand as a light behind everybody. All years fit the screen. Of a large generation only the straight line, its partners and siblings have a row; the others are dots over the year of their birth, which open on a press.
- **Going nearer shows more of a person** (D-176): a dot, a face, a name, the dates. Nobody changes their place for it, and what is close up is drawn only for the part in view (`boxAhead`). In the whole family the room of a person decides (`everyone/near.ts`), everywhere else the size of the box or card on screen (`picture/detail.ts`), so the same zoom shows the same of a person in every tree (D-178); fan and ancestors show every known ancestor up to twelve generations. In the time the years are pulled apart, the dots grow into faces, and from sixfold on everybody has a row (`time/layout.ts`); the years follow whoever scrolls down.
- **Colours by sex** (`views/family/tints.ts`) wherever everybody is shown and in the far generations of fan and ancestors (D-177). The surname is the other choice, in the settings: then every name has a colour, taken from the whole project, so that a filter changes none and nobody is grey. There is no legend in the toolbar; a surname is looked for with the filter.
- **One tree** (D-177): what differs is whom it shows, "Alle", "Verwandte", "Vorfahren" or "Umfeld" (`TreeReach`), and how it is drawn follows from that. The ancestors lie on their side, because names need width, and can be bent into a fan. While nobody is chosen there is only everybody and no second line. Zooming out of a person's tree leads to everybody (`onZoomedOut` of the canvas).
- **Persons move along between the views** (`views/tree/carry.ts`, ADR 009). Between the forms of the tree everybody glides on one canvas (ADR 021). To and from list, map and time, where somebody is a row or a dot, their place is marked (`CARRIES`) and their face flies in a layer above both pictures.
- **Nothing in the toolbar moves** from one lens to the next: lenses, search, filter, years, and at the end the names, always in this order; what belongs to one lens has the second line, where the list has its views.
- **The names of the list stand beside every picture** where there is room (`views/family/names-beside.tsx`, D-180): the same rows, order and filter, one column of the same table. Pointing at a name marks the person in the picture, pressing it is a press on them there. The table and the names are one thing in the page change (`NamesMorph`), so the list narrows and the picture opens beside it. The setting is the viewer's and stays on the device.
- **Enter in the search goes to the next match** in every picture, Shift+Enter back.
- **Nothing is edited in the list, the map and the time.** Tree, fan, pedigree and Umfeld keep their edit mode.
- **One answer to "who lived then"** (`views/family/years.ts`): bars, map, list and pale persons ask it, so a number never differs between lenses.

**Navigation, still as before.**

- A record is a page below its section, with an address of its own; reading and editing have separate addresses. Breadcrumbs show the place in the hierarchy, Back and Forward the pages visited, Up the page above.
- Each section keeps its own place; links in the sidebar go through `sectionHref`.
- Another new "current X" shared by several pages needs an ADR.

**What it means for citations, conflicting values and search.** The lenses only read: citations stay on the claims, every lens takes the same value where dates conflict (the first, as the profile does), and the search looks through the texts the persons register already searched.

**Consequences.** The register "Personen" has no page of its own; `#/persons` and `#/tree/…` still lead to the right lens. Laying out everybody takes about half a second for 3,000 persons and runs in a worker above 600. Zahlen can count the filtered persons, and a picture leads to the poster of the same thing.
