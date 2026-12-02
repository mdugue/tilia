# ADR 009 — View transitions and morphing records

**Status:** accepted · 2026-11-30

**Context.** Tilia should feel like an app, not like pages that are swapped: where something goes when it is pressed should be visible. The platform has what is needed (CSS view transitions, in WKWebView since Safari 18), and React 19 drives them with `<ViewTransition>`; no animation library.

**Decision.**

- **The route is React state, changed in a transition.** `RouteProvider` (`state/router.ts`) follows the hash and sets the route inside `startTransition`, tagged with the kind of navigation (`addTransitionType`): `nav-forward` (deeper: register → record, record → edit), `nav-back` (up, or the history went back), `nav-lateral` (another section).
- **Quiet, short motion, the way desktop apps do it.** Checked in slow-motion film strips against the usual guidance (Material "fade through" and "shared axis", Apple HIG on motion): content fades, chrome stays, few things move, and nothing takes longer than 300 ms.
  1. _Page_ (`ViewOutlet`): the old content fades out in 90 ms and never moves; the new content fades in over 180 ms, starting at 50 ms, so the panel is never empty. Going deeper or back, the new content also comes 8 px from that side; sideways there is no direction.
  2. _Page header_ (`Page`): the bar is the same on every page. It carries one name (`page-header`), stays where it is and cross-fades its content in 120 ms, so the frame of the page never blinks. The shell (sidebar, frame) is not part of any transition; the marker of the current sidebar section slides.
  3. _Pane_ (`PaneSwap`): a detail pane next to a list (families, places, sources, media) and the tree variants change like a sideways page. Graph, fan chart, pedigree and list are one page under one header.
  4. _Record_ (`Morph`): a person's portrait travels from where it was pressed to the head of the person page, and back, in 300 ms on an emphasised curve.
  5. _Record between reading and editing_ (`RecordBlock`, D-53): the page stays, but its blocks change their height. Every block glides to where it stands in the other state while its content cross-fades, in 220 ms; a block only one state has fades in late or leaves early. The header cross-fades as between two pages. This is the one place where `update` animates, and only for a navigation (`nav-forward`, `nav-back`), so typing and saving stay still.
- **Only the portrait travels.** A name changes size, weight and often its wording between a row ("Lindner, Johann") and a headline ("Johann Lindner"); moving it either jumps or ghosts, and a second moving element crosses the text under it. The name fades with its page.
- **One name per record, one place per page.** A view transition name may exist once in a page. The person page (the _hero_) always carries `avatar-person-<id>`. Every other place a person is shown has a _slot_ ("register", `tree:<node>`, `children:<family>`); only the slot that was pressed last carries the name (`markMorph`). A list that can show a person twice puts the row into the slot.
- **A list comes back as it was left.** The way back can only morph into a row that exists in the first frame, so a register remembers its scroll offset and size (`use-list-virtualizer.ts`, `restoreKey`) and renders those rows at once.
- **Every boundary has `default="none"`,** and the root cross-fade is switched off. Background updates (a save, a filter) therefore never animate.
- **What arrives late fades in.** The family graph is laid out after its page is there; it appears with a 200 ms fade (`.tilia-appear`) instead of popping.
- **Timing and curves** are variables in `styles.css` (`--vt-*`). `prefers-reduced-motion` removes all of it. Pseudo-elements cannot be grouped with `:is()`; each `::view-transition-*` selector is written out.

**Consequences.** Without view transitions the app works the same, without movement. Going back to the family graph has no morph: its layout is computed after the first frame. Media have no morph yet (thumbnail and preview are on the same page). React only animates a boundary that has no DOM node around it in the part that changed; `PaneSwap` therefore takes the pane's own element as its child.
