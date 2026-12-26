# ADR 005 — Family graph: model and ELK layout in a worker

**Status:** accepted; the renderer is described in ADR 010 (2026-12-01). Since ADR 024 a couple with its union is one node for ELK, and only unions that have no place in such a block have a row of their own.

**Context.** The graph must draw a DAG (several unions per person, pedigree collapse, adoption), stay interactive with ~1,000 persons and be reusable for print/PDF. ELK (GWT, ~1.5 MB) blocks for 0.1–1 s per layout.

**Decision.** Three layers in `packages/ui/src/views/graph`, each depending only on the one above it:

- `model/` (pure, tested): `buildGraphModel(snapshot, options)` → persons, union nodes, edges (partner → union → child only), stable ids `p:<id>` / `u:<id>`, ranks (focus 0), display data. It also fixes the left-to-right order: pedigree order upwards, partners adjacent (several unions: person in the middle), children by parent position: each row's sibling groups follow the place of their parents in the row above, also for the focus person's own siblings (D-108). Siblings come in the order of the snapshot, which is their birth order.
- `layout/` (pure + worker): `toElkGraph` / `fromElkGraph` give a renderer-neutral `GraphLayout` (boxes, polyline routes); `routePath` turns a route into SVG. `LayoutClient` posts to `elk.worker.ts` (`new Worker(new URL("elk.worker.ts", import.meta.url), { type: "module" })`, its own chunk in both apps), which imports `elkjs/lib/elk.bundled.js` and so runs ELK's in-thread engine inside the worker.
- `view/`: draws the layout on the shared canvas (ADR 010); `layout/scene.ts` pairs model and layout for it. Nodes are not draggable, the layout is authoritative.

**ELK options** (`ELK_ROOT_OPTIONS`): `layered`, `DOWN`, `ORTHOGONAL` routing; `partitioning` with partition `2·rank` for persons and `2·rank+1` for unions (one row per generation, unions between); `layering.strategy=LONGEST_PATH` (partitions already fix the layers; network simplex cost 5× the time); `considerModelOrder=NODES_AND_EDGES` + `forceNodeModelOrder` (the model order wins over crossing minimisation); `BRANDES_KOEPF`/`BALANCED`; `FIXED_SIDE` north/south ports for persons; a union takes each partner's line at a north port of its own, all at the middle of its top (`FIXED_POS`), since ELK merges all lines that meet at one port into one hyperedge on one track, and through a person with several unions that chained every partner's line onto a single track; `separateConnectedComponents=false` (rows stay aligned).

**Consequences / rules.**

- The main thread never imports `elk.bundled.js` (tests may). One request is in flight, only the newest waiting one is kept, superseded ones reject with `LayoutCancelledError`; a worker failure shows a retry message, there is no synchronous fallback.
- ELK orders nodes with parents by their parents' position, so a couple whose partners both have shown siblings is not always adjacent; in-laws always are.
- Rank conflicts (implex over unequal depth) move ancestors up and descendants down until every child is below its parents; the focus stays at 0.
- elkjs installs `self.onmessage` when loaded in a worker: `elk.worker.ts` must assign its own handler after the import.
- A print renderer takes `buildGraphModel` → `toElkGraph` → ELK → `fromElkGraph` + `routePath`; it may use `layout/scene.ts` but must not import `view/`.
