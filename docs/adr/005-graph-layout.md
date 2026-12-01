# ADR 005 — Family graph: model, ELK layout in a worker, React Flow renderer

**Status:** model and layout stand; the React Flow renderer was replaced by ADR 010 (2026-12-01).

**Context.** The graph must draw a DAG (several unions per person, pedigree collapse, adoption), stay interactive with ~1,000 persons and be reusable for print/PDF. ELK (GWT, ~1.5 MB) blocks for 0.1–1 s per layout.

**Decision.** Three layers in `packages/ui/src/views/graph`, each depending only on the one above it:

- `model/` (pure, tested): `buildGraphModel(snapshot, options)` → persons, union nodes, edges (partner → union → child only), stable ids `p:<id>` / `u:<id>`, ranks (focus 0), display data. It also fixes the left-to-right order: pedigree order upwards, partners adjacent (several unions: person in the middle), children by parent position.
- `layout/` (pure + worker): `toElkGraph` / `fromElkGraph` give a renderer-neutral `GraphLayout` (boxes, polyline routes); `routePath` turns a route into SVG. `LayoutClient` posts to `elk.worker.ts` (`new Worker(new URL("elk.worker.ts", import.meta.url), { type: "module" })`, its own chunk in both apps), which imports `elkjs/lib/elk.bundled.js` and so runs ELK's in-thread engine inside the worker.
- `view/` + `layout/flow.ts`: React Flow only renders; nodes are not draggable, the layout is authoritative.

**ELK options** (`ELK_ROOT_OPTIONS`): `layered`, `DOWN`, `ORTHOGONAL` routing; `partitioning` with partition `2·rank` for persons and `2·rank+1` for unions (one row per generation, unions between); `layering.strategy=LONGEST_PATH` (partitions already fix the layers; network simplex cost 5× the time); `considerModelOrder=NODES_AND_EDGES` + `forceNodeModelOrder` (the model order wins over crossing minimisation); `BRANDES_KOEPF`/`BALANCED`; `FIXED_SIDE` north/south ports; `separateConnectedComponents=false` (rows stay aligned).

**Consequences / rules.**

- The main thread never imports `elk.bundled.js` (tests may). One request is in flight, only the newest waiting one is kept, superseded ones reject with `LayoutCancelledError`; a worker failure shows a retry message, there is no synchronous fallback.
- ELK orders nodes with parents by their parents' position, so a couple whose partners both have shown siblings is not always adjacent; in-laws always are.
- Rank conflicts (implex over unequal depth) move ancestors up and descendants down until every child is below its parents; the focus stays at 0.
- elkjs installs `self.onmessage` when loaded in a worker: `elk.worker.ts` must assign its own handler after the import.
- A print renderer takes `buildGraphModel` → `toElkGraph` → ELK → `fromElkGraph` + `routePath`; it must not import `view/` or `layout/flow.ts`.
- `onlyRenderVisibleElements` leaves off-screen nodes unmeasured: nodes carry `width`/`height` and static `handles`, and every `fitView` passes `includeHiddenNodes: true`; otherwise React Flow fits and connects only what was rendered.
