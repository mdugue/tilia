# ADR 015 — The picture is the page: one room, nothing said twice, empty shapes, a floating glance

**Status:** accepted · 2026-12-10 · Manuel's go on the concept "Diagramme ruhiger und stimmiger" (https://claude.ai/artifact/2STZYYZ3Yr3QhUanJLg1S9)

**Context.** Manuel found three things in the trees that did not fit. The Umfeld was a page of its own that faded in and out while the other variants carried their persons across (ADR 009, D-59). A person without anyone in their Umfeld got a sentence in a box ("Für diese Person nennen die Einträge noch niemanden …"). And beside every variant stood a column with the person's parents, siblings, partners and children, which the picture next to it already showed, above pictures and a map that were the only things the picture did not have.

**Decision.** Four principles, for the trees first and for every view that shows a picture:

1. **One room, no page switches.** Changing the kind of picture is a change in place: the persons both pictures show glide from where they stood (`useCarried`). The Umfeld opens in two beats: the family glides onto its inner ring, which grows out of the person in the middle, then the outer rings open and their people appear one after another (`later` of `useCarried`, `appearing` with `spread`, `data-grow`). Leaving it is the same in reverse, from the places the circle remembers.
2. **What the picture shows is not repeated beside it.** The side panel is gone. What the picture cannot show (where a life took place, its pictures, how the person is related to the home person) and the way to the profile float over the tree in the **life card** (`views/tree/life-card.tsx`). A union pressed in the graph shows its kind, its marriage and the way to the family there; its partners and children stand beside it in the graph.
3. **Emptiness shows its shape.** The Umfeld's ring is always drawn. Empty, it carries small words on its arc that name who could stand there for this person: godparents only where a birth or baptism is known, wedding witnesses only with a union. In the tree's edit mode the same ring offers four empty places (godparents, witnesses per marriage with its year, friends, neighbours) that open the person search and put the person where they belong (ADR 014): at the baptism or birth (a baptism is begun when there is neither), at the marriage, or as a tie.
4. **What is only a glance floats.** The life card stands in a corner over the tree. Each of its parts appears only when it has something (map head, place names when no place has coordinates, up to three pictures and a count, the relation), "Profil anzeigen" always stands at its bottom right, and with nothing else to show the card is only that button. It fades and lets the pointer through while the tree is dragged or zoomed, folds to a pill that says what it holds ("1 Ort · 4 Bilder"), and is dragged by its handle to one of three corners; the fourth belongs to the zoom tools, so the graph's minimap moved beside them. Corner and fold are remembered per device. It is not there while the tree is edited. Below 900 px a pill bottom right opens the sheet with the same contents, with name and portrait, since the sheet covers the picture.

**Consequences / rules.**

- No view gets a column beside its picture that lists what the picture shows. A new glance at a record over a picture uses `LifeCard`.
- An empty area of a picture is drawn as the shape it would have, with words on it where they help, not as a sentence in a box.
- The Umfeld is editable like the other kinds of tree (`EDITABLE_TREE_MODES` is gone); its places live in `views/circle/edit.tsx`.
- Not built: the fit of a tree keeping the card's corner free; Escape folding the card; the card on the overview's fan.
