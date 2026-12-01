import type { TreeSnapshot } from "@tilia/core";

import {
  freeSlotOf,
  missingParent,
} from "../../../components/editors/family-plan";
import { byRow } from "./order";
import { slotNodeId, unionNodeId } from "./types";
import type {
  GraphEdge,
  GraphModel,
  GraphPerson,
  GraphSlot,
  GraphUnion,
  SlotEdge,
} from "./types";

const EMPTY: readonly never[] = [];

interface Builder {
  snapshot: TreeSnapshot;
  model: GraphModel;
  /** Where each person stands in the model order. */
  order: ReadonlyMap<string, number>;
  slots: GraphSlot[];
  edges: SlotEdge[];
  /**
   * Per person the right-most node that stands above them, person or
   * place: the next place in that row opens to the right of it.
   */
  above: Map<string, string>;
  /** The place of the missing partner, per union node. */
  missingPartner: Map<string, string>;
}

/**
 * Adds a place and the dashed line it hangs on: `joinId` is the union or
 * person it belongs to. Parents and partners stand above that node,
 * children and siblings below it.
 */
const place = (builder: Builder, slot: GraphSlot, joinId: string): void => {
  const below = slot.role === "child" || slot.role === "sibling";
  builder.slots.push(slot);
  builder.edges.push({
    id: `e:${slot.id}`,
    kind: "slot",
    source: below ? joinId : slot.id,
    target: below ? slot.id : joinId,
  });
};

/** The node of `ids` that stands furthest to the right (or left). */
const outermost = (
  builder: Builder,
  ids: readonly string[],
  side: "left" | "right"
): string | undefined => {
  let found: string | undefined;
  for (const id of ids) {
    const at = builder.order.get(id);
    const best = found === undefined ? undefined : builder.order.get(found);
    const further =
      at !== undefined &&
      (best === undefined || (side === "right" ? at > best : at < best));
    if (further) {
      found = id;
    }
  }
  return found;
};

/**
 * Where a place above `person` opens: right of whatever stands above the
 * nearest neighbour to the left, so the lines of a row do not cross.
 */
const besideAbove = (
  builder: Builder,
  person: GraphPerson
): GraphSlot["beside"] => {
  const at = builder.order.get(person.id) ?? 0;
  for (let index = at - 1; index >= 0; index -= 1) {
    const neighbour = builder.model.persons[index];
    if (neighbour?.rank !== person.rank) {
      break;
    }
    const id = builder.above.get(neighbour.id);
    if (id !== undefined) {
      return { id, side: "after" };
    }
  }
  return null;
};

/** A recorded union with room for a partner: the place next to the known one. */
const addMissingPartners = (builder: Builder): void => {
  const persons = new Map(
    builder.model.persons.map((person) => [person.id, person])
  );
  for (const union of builder.model.unions) {
    const { familyId } = union;
    const known = outermost(builder, union.partnerIds, "right");
    let top = known;
    if (freeSlotOf(builder.snapshot, familyId) !== null) {
      const [firstChild] = union.childIds;
      const child =
        firstChild === undefined ? undefined : persons.get(firstChild);
      // Above the focus person a union with a shown child is somebody's
      // parents, and so is one of which only the children are known.
      const parents = child !== undefined && (union.rank < 0 || !known);
      const role = parents ? "parent" : "partner";
      const id = slotNodeId(role, familyId);
      const partner = known === undefined ? undefined : persons.get(known);
      let beside: GraphSlot["beside"] = null;
      if (known) {
        beside = { id: known, side: "after" };
      } else if (child) {
        beside = besideAbove(builder, child);
      }
      place(
        builder,
        {
          beside,
          created: { familyId, kind: "partner-in-family" },
          existing: { familyId, kind: "family-partner" },
          id,
          ofPersonId: (role === "parent" ? child : partner)?.personId ?? null,
          rank: union.rank,
          role,
        },
        union.id
      );
      builder.missingPartner.set(union.id, id);
      top = id;
    }
    if (top) {
      for (const childId of union.childIds) {
        builder.above.set(childId, top);
      }
    }
  }
};

/**
 * Somebody in the focus person's generation or above it without any
 * parents: one place above them. The second parent gets a place once the
 * first is there.
 */
const addMissingParents = (builder: Builder): void => {
  for (const person of builder.model.persons) {
    const { personId } = person;
    const known = builder.snapshot.familiesByChild.get(personId) ?? EMPTY;
    if (person.rank <= 0 && known.length === 0) {
      const id = slotNodeId("parent", personId);
      place(
        builder,
        {
          ...missingParent(personId),
          beside: besideAbove(builder, person),
          id,
          ofPersonId: personId,
          rank: person.rank - 1,
          role: "parent",
        },
        person.id
      );
      builder.above.set(person.id, id);
    }
  }
};

/** A brother or sister of the focus person: a place in front of the row. */
const addSiblings = (builder: Builder, focus: GraphPerson): void => {
  for (const union of builder.model.unions) {
    const first = union.childIds.includes(focus.id)
      ? outermost(builder, union.childIds, "left")
      : undefined;
    if (first) {
      const { familyId } = union;
      place(
        builder,
        {
          beside: { id: first, side: "before" },
          created: { familyId, kind: "child-of-family" },
          existing: { familyId, kind: "family-child" },
          id: slotNodeId("sibling", familyId),
          ofPersonId: focus.personId,
          rank: focus.rank,
          role: "sibling",
        },
        union.id
      );
    }
  }
};

/** A child for each union of the focus person, after the children it has. */
const addChildren = (
  builder: Builder,
  focus: GraphPerson,
  own: readonly GraphUnion[]
): void => {
  let last: string | undefined;
  for (const union of own) {
    const { familyId } = union;
    const id = slotNodeId("child", familyId);
    const after = outermost(builder, union.childIds, "right") ?? last;
    place(
      builder,
      {
        beside: after ? { id: after, side: "after" } : null,
        created: { familyId, kind: "child-of-family" },
        existing: { familyId, kind: "child", personId: focus.personId },
        id,
        ofPersonId: focus.personId,
        rank: focus.rank + 1,
        role: "child",
      },
      union.id
    );
    last = id;
  }
};

/**
 * A further partner of the focus person: a place at the end of their row,
 * joined by a union that is not recorded yet. Without any union so far,
 * that one also carries the place of a first child.
 */
const addPartner = (
  builder: Builder,
  focus: GraphPerson,
  own: readonly GraphUnion[]
): GraphUnion => {
  const { personId } = focus;
  const pending: GraphUnion = {
    childIds: [],
    familyId: "",
    id: unionNodeId(`new:${personId}`),
    marriageYear: null,
    partnerIds: [focus.id],
    pending: true,
    rank: focus.rank,
    type: "unknown",
  };
  const missing = own
    .map((union) => builder.missingPartner.get(union.id))
    .findLast((id) => id !== undefined);
  const row = [focus.id, ...own.flatMap((union) => union.partnerIds)];
  const end = missing ?? outermost(builder, row, "right") ?? focus.id;
  builder.edges.push({
    id: `e:${pending.id}`,
    kind: "slot",
    source: focus.id,
    target: pending.id,
  });
  place(
    builder,
    {
      beside: { id: end, side: "after" },
      created: { kind: "partner-of", personId },
      existing: { kind: "partner", personId },
      id: slotNodeId("partner", personId),
      ofPersonId: personId,
      rank: focus.rank,
      role: "partner",
    },
    pending.id
  );
  if (own.length === 0) {
    place(
      builder,
      {
        beside: null,
        created: { kind: "child-of-person", parentId: personId },
        existing: { kind: "child", personId },
        id: slotNodeId("child", personId),
        ofPersonId: personId,
        rank: focus.rank + 1,
        role: "child",
      },
      pending.id
    );
  }
  return pending;
};

/**
 * The model with its empty places, for a tree that is being edited:
 * - a parent for everybody in the focus person's generation or above who
 *   has none, and the second partner of every shown union that has one;
 * - for the focus person a further partner, a child per union and a
 *   brother or sister per parent family.
 * The places hang on dashed lines of their own (`SlotEdge`) and take part
 * in the layout like persons. Pure and deterministic.
 */
export const withSlots = (
  snapshot: TreeSnapshot,
  model: GraphModel,
  focusId: string
): GraphModel => {
  const focus = model.persons.find((person) => person.personId === focusId);
  if (!focus) {
    return model;
  }
  const builder: Builder = {
    above: new Map(),
    edges: [],
    missingPartner: new Map(),
    model,
    order: new Map(model.persons.map((person, index) => [person.id, index])),
    slots: [],
    snapshot,
  };
  addMissingPartners(builder);
  addMissingParents(builder);
  addSiblings(builder, focus);
  const own = model.unions.filter((union) =>
    union.partnerIds.includes(focus.id)
  );
  addChildren(builder, focus, own);
  const pending = addPartner(builder, focus, own);
  const edges: GraphEdge[] = [...model.edges, ...builder.edges];
  return {
    edges,
    persons: model.persons,
    slots: builder.slots,
    // The pending union follows the recorded ones of its row it stands at.
    unions: [...model.unions, pending].toSorted(byRow(builder.order)),
  };
};
