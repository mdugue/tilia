# ADR 024: One way to read and to press every tree

Status: accepted (2026-12-26)

## Context

The trees shared their data (ADR 020), their renderer (ADR 021), their vocabulary (ADR 022) and their zoom (ADR 023), and Manuel still found that they "do not come out of one mould". Going through all of them side by side showed why: they looked alike and behaved and read differently.

- **Direction.** Relatives had older generations above, ancestors had them to the right. The same grandfather was at the top in one tree and at the edge in the other.
- **Couples.** Side by side with a ring under them among the relatives, far apart without a ring among the ancestors, two loose dots in "Alle".
- **Pressing.** A press made somebody the centre here, left the view there, opened the profile elsewhere.
- **Zooming.** Going farther away exchanged the people: from a person's relatives one ended up at everybody.
- **From afar and close up.** "Alle" turned dots into round faces, the other trees coloured fields into boxes.

## Decision

1. **Older is above, in every tree.** The ancestors stand upright, like the relatives and like everybody. A generation of many is drawn smaller, so a chart of twelve generations stays about as wide as one of four.
2. **A couple is one block**: two boxes beside each other on one line, the husband at the left, with the union between them (`views/graph/layout/stack.ts`). A couple never changes sides, whoever is chosen. Children leave from the union; the line of each partner's own parents ends at their own box, and the block stands in the middle under the parents of both. Who was married twice stands between the two. ELK lays out blocks, not persons (replaces the row of unions of ADR 005). A first version put the partners on top of each other to save half of the width; Manuel did not want that ("Warum stehen Paare nun übereinander?"): the lower partner looks like a child of the upper one, against point 1.
3. **"Alle" is the same tree without somebody in the middle.** Up to 150 persons it is laid out by the same engine, with the same boxes and lines; trees that are not joined are packed beside each other. Larger families keep the fast layout of dots, and close up each dot becomes the same box.
4. **The first press chooses, the second opens.** Pressing a person chooses them: they come to the middle, the view stays what it is. Pressing whoever is chosen opens their profile. It is the same in Alle, Verwandte, Vorfahren, Fächer, Umfeld, map and time, with Enter as well. This is no double click: there is no time between the two. The list is the register and opens the profile at once.
5. **Zooming never changes who is there.** It only shows more or less of each person. Whom the tree shows is changed by the switch alone (replaces "zooming out leads to everybody", D-177).
6. **One ladder**: a dot, from 48 px a box with face and first name, from 112 px the whole box. No face without a box in a tree. The union is a joint in the line until the boxes are whole, then it says its year and can be pressed.

**Exceptions, each with a reason.** The fan bends the boxes, because it shows the shape of the ancestry on a small area; its far fields stay filled, or the shape would fall apart into dots. The Umfeld is a circle, because its people have no generations. In the time a person is as long as their life, on the map they are where they were.

## Consequences

- Siblings keep the order of the family, except where their own marriages would make two lines cross: there the engine exchanges the two.
- A wide generation is wide, and wider with partners beside each other. So a tree opens whole only where its boxes are 64 pixels wide, else around the chosen person; on a phone that is the usual case.
- The arrow keys go to the nearest box in the ancestors as among the relatives; only the fan goes by generation.
- After a press nothing opens by itself for whoever comes to lie under a resting pointer (`endPreview`).
- Nothing changes for citations, conflicting values and search: the same persons are marked and found as before.
