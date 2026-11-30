# ADR 009 — View transitions and morphing records

**Status:** accepted · 2026-11-30

**Context.** Tilia should feel like an app, not like pages that are swapped: where something goes when it is pressed should be visible. The platform has what is needed (CSS view transitions, in WKWebView since Safari 18), and React 19 drives them with `<ViewTransition>`; no animation library.

**Decision.**

- **The route is React state, changed in a transition.** `RouteProvider` (`state/router.ts`) follows the hash and sets the route inside `startTransition`, tagged with the kind of navigation (`addTransitionType`): `nav-forward` (deeper: register → record, record → edit), `nav-back` (up, or the history went back), `nav-lateral` (another section).
- **Three levels of movement, nothing else moves.**
  1. _Page_ (`ViewOutlet`): the old page fades out quickly, the new one fades in, offset 24 px in the direction of travel; sideways there is no direction, only a slight settle. The shell (sidebar, frame) is not part of it.
  2. _Pane_ (`PaneSwap`): a detail pane next to a list (families, places, sources, media) and the tree variants change the same sideways way. The tree header stays (`Page.headerName`), because graph, fan chart, pedigree and list are one page.
  3. _Record_ (`Morph`): a person's portrait and name travel from where they were pressed to the head of the person page, and back. The marker of the current sidebar section slides.
- **One name per record, one place per page.** A view transition name may exist once in a page. The person page (the _hero_) always carries `avatar-person-<id>` and `name-person-<id>`. Every other place a person is shown has a _slot_ ("register", `tree:<node>`, `children:<family>`); only the slot that was pressed last carries the name (`markMorph`). A list that can show a person twice puts the row into the slot.
- **Text is not scaled.** A name changes size between a row and a headline; scaling the bitmap ghosts. The new text is shown at its own size and only moves (`.morph-text`). Portraits scale and keep their round crop (`.morph`).
- **A list comes back as it was left.** The way back can only morph into a row that exists in the first frame, so a register remembers its scroll offset and size (`use-list-virtualizer.ts`, `restoreKey`) and renders those rows at once.
- **Every boundary has `default="none"`,** and the root cross-fade is switched off. Background updates (a save, a filter) therefore never animate.
- **Timing** in `styles.css`: 120 ms out, 200 ms in, 380 ms for what travels, one easing curve. `prefers-reduced-motion` removes all of it.

**Consequences.** Without view transitions the app works the same, without movement. Going back to the family graph has no morph: its layout is computed after the first frame. Media have no morph yet (thumbnail and preview are on the same page). React only animates a boundary that has no DOM node around it in the part that changed; `PaneSwap` therefore takes the pane's own element as its child.
