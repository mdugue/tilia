# ADR 010 — One canvas for every tree view, without React Flow

**Status:** accepted · 2026-12-01 · replaces the renderer part of ADR 005

**Context.** React Flow drew the family graph, but Tilia used little of it: ELK already computes positions and edge routes, nodes are neither dragged nor connected. What remained was pan and zoom, a node container, a minimap and culling, paid for with invisible handles, a second stylesheet with its own variables, DOM queries on library class names and special rules for unmeasured nodes. The fan chart and the pedigree had a different, simpler zoom (a scroll container with buttons). `@ui-sdk/core` ships `createViewport`, the same pan and zoom as a behavior.

**Decision.**

- **`components/canvas`** is one primitive (`canvas.ts`, `definePrimitive` + `createViewport`) and its React parts (`canvas-parts.tsx`): a frame, a findable pane, the world, a minimap and its view box. The viewport, the frame size, the bounds and the glide flag are live state, so panning renders nothing. `Canvas` adds the zoom buttons (a ui-sdk `Toolbar`); a `CanvasController` offers `fit`, `shift`, `zoomIn`, `zoomOut` to the view.
- **Gestures.** Drag or scroll pans, pinch or Ctrl/⌘ + scroll zooms, `+` / `−` / `0` on the focused frame. A drag may start on an item: after a few pixels (ui-sdk's `dragThreshold`) it becomes a pan and the press it would have ended in is dropped, so a slice or a person box is still pressed with a click. Moves made from code (fit, zoom buttons, keeping an anchor in place) glide: the world carries `data-gliding` until its transition ends, and `--tilia-glide` (240 ms) is the one duration for the world, the nodes and the edges' return. Gestures do not glide, and the global reduced-motion rule turns all of it off.
- **Fitting.** A canvas is fitted to its `bounds` once, when its frame first has a size. Later resizes leave the view alone, so nothing moves under the pointer when a side panel opens; the fit button brings the whole tree back. The minimap is a pointer shortcut and hidden from assistive technology; the canvas keys reach every place.
- **Graph** (`views/graph`): `layout/scene.ts` pairs the model with the layout (`placedNodes`, `routedEdges`, pure and tested). Every node is a positioned shell with one `<button>` (select, double press to re-centre, keys) and its branch buttons beside it; all edges are paths in one SVG. Each node subscribes to its own selection, so selecting renders two nodes. Arrow keys go to the nearest node on screen (ui-sdk's `nearestInDirection`); focusing it pans the canvas. Every node stays a tab stop: a roving focus would hide all but one from Tab.
- **No culling in JavaScript.** All nodes are in the document with `content-visibility: auto`: the browser skips what is off screen, while find in page (Ctrl/⌘ + F) and Tab still reach every person. Measured in headless Chromium with 1,457 persons and 364 unions on screen: panning stays at 60 frames per second, zoom steps cost up to about 130 ms.
- **Fan chart and pedigree** render their scene SVG at its natural size inside the same `Canvas`; the scroll-based `ZoomPane` is gone.

**Consequences / rules.**

- No graph or pan/zoom library; a new tree variant draws into `Canvas`.
- `createViewport` is marked experimental in ui-sdk (0.1.0-beta.20). Everything that touches it is in `components/canvas/canvas.ts`.
- The viewport starts a drag from a `pointerdown` only and has no threshold of its own, so a drag that began on an item hands it a synthesized one. This keeps a two-finger pinch that starts on items working; it is the one place that works around ui-sdk and should go once `createViewport` can start from an item.
- Inline styles from a slot's `attrs` win over style sheets: the look and position of the frame, zoom toolbar and minimap come from `[data-slot="canvas…"]` rules in `styles.css`, not from the primitive.
- An SVG directly inside the world needs an explicit CSS size (`style`), because ui-sdk sizes a bare `<svg>` in a slot like an icon.
- The primitive has no DOM tests: the ui package has no DOM test environment. Its pure parts (`layout/scene.ts`, the view state) are tested; gestures were checked in a browser.
- The minimap shows `bounds`; a tree far wider than high (hundreds of leaves) makes it a thin strip.
- Lost with React Flow: the dotted background and its attribution; nothing else that Tilia used.
