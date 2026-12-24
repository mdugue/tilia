# ADR 020 — One family, many lenses

**Status:** accepted · 2026-12-24 · replaces ADR 007 (navigation model), whose still valid parts are repeated here

**Context.** "Personen", "Familien" and "Stammbaum" were three sections, each with its own search, filters and person, though all of them show the same persons. ADR 007 kept them apart on purpose: opening a person in one place was not to change another. The price was that a question could not be carried on: who was found in the list had to be looked for again in the tree and on the map. Manuel wanted one integrated concept, built in full.

**Decision.**

- **One section, "Familie"** (`views/family`, `#/family/<lens>/<person>`). List, tree, fan, pedigree, Umfeld, map and time are lenses on it. Families are a grouping of the list. The sidebar leads to the lens looked through last.
- **Three things are shared and go along:** the search with its filters, the person in the centre, and the year.
- **A lens that shows everybody leaves out** who does not match (list, map, time). **A picture around a person keeps them, pale**, and says how many who match are in it and how many are not: a tree with holes would be a wrong tree.
- **The person in the centre** is whoever was chosen or opened last. The home person is untouched. In the list a row opens the profile; in a picture a press puts the person in the centre. Nobody is recentred by a filter.
- **The filter of the family ends with the session.** A tree half pale because of last week's filter looks broken. Other registers keep theirs.
- **"Alle" is the tree of everybody, each person a dot** (`views/everyone`): the net of the poster "Alle" with room for a dot. It is a switch in the tree, "Umgebung | Alle", not a lens of its own, since it answers the same question for more persons. The map uses the same dots where a place has more than twelve persons.
- **The time** (`views/time`) gives each life a row of its own, as long as it was, a generation under the other as seen from the person in the centre, whose own years stand as a light behind everybody. All years fit the screen. Of a large generation only the straight line, its partners and siblings have a row; the others are dots over the year of their birth, which open on a press.
- **One colour per surname** (`views/family/stems.ts`) wherever everybody is shown (Alle, map, time): the eight most frequent, taken from the whole project, so that a filter changes no colour. The names stand in the second line of the toolbar, are the legend and filter by a press.
- **Nothing in the toolbar moves** from one lens to the next: lenses, search, filter, years, always in this order; what belongs to one lens has the second line, where the list has its views.
- **Enter in the search goes to the next match** in every picture, Shift+Enter back.
- **Nothing is edited in the list, the map and the time.** Tree, fan, pedigree and Umfeld keep their edit mode.
- **One answer to "who lived then"** (`views/family/years.ts`): bars, map, list and pale persons ask it, so a number never differs between lenses.

**Navigation, still as before.**

- A record is a page below its section, with an address of its own; reading and editing have separate addresses. Breadcrumbs show the place in the hierarchy, Back and Forward the pages visited, Up the page above.
- Each section keeps its own place; links in the sidebar go through `sectionHref`.
- Another new "current X" shared by several pages needs an ADR.

**What it means for citations, conflicting values and search.** The lenses only read: citations stay on the claims, every lens takes the same value where dates conflict (the first, as the profile does), and the search looks through the texts the persons register already searched.

**Consequences.** The register "Personen" has no page of its own; `#/persons` and `#/tree/…` still lead to the right lens. Laying out everybody takes about half a second for 3,000 persons and runs in a worker above 600. Zahlen can count the filtered persons, and a picture leads to the poster of the same thing.
