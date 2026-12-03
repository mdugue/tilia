# ADR 007 — Navigation model: list–detail, independent sections

**Context.** Opening a person in the register used to change the "focus person" of the graph and the ancestor chart as well. One global selection shared by unrelated views is hard to predict and has no visible hierarchy.

**Decision.** Urahn follows the list–detail pattern of Material's canonical layouts and Apple's HIG sidebars / split views.

- The sidebar lists sections. Each section keeps its own place (`sectionHref` in `packages/ui/src/state/router.ts`): clicking another section returns to where the user last was there; clicking the active section goes to its top level.
- A record page is a drill-down below its register (`#/person/<id>` belongs to "Personen") and shows where it sits (breadcrumb / back). The register keeps search, filters and the last opened row.
- Viewing and editing are separate modes with separate URLs (`#/person/<id>` and `#/person/<id>/edit`).
- The tree views (graph, ancestor charts) share one root person (`treeRootId`). Only an explicit action changes it: "show in tree", re-centring inside the tree, or a link that names the person.
- Three different ways to move, never mixed up: **breadcrumbs** show the place in the hierarchy (location-based, e.g. "Personen › Name" — not the path taken, per NN/g); **back / forward** walk the pages visited (toolbar buttons, Cmd+[ / Cmd+], browser buttons on the web); **up** goes to the parent page (Cmd+↑). Person 1 → person 2 is history, so back returns to person 1 while the breadcrumb still reads "Personen › Person 2".
- "Recently visited" (`state/history.ts`, per project) is the way back across sections; it never changes what a section shows.

**Consequences / rules.**

- No view may change another section's selection, filters or root as a side effect of opening a record.
- New global "current X" state needs an ADR; prefer the URL or per-section state.
- Sidebar links must go through `sectionHref`; record pages must be reachable by URL alone.
