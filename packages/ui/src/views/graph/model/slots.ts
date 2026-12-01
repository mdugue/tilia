import type { TreeSnapshot } from "@tilia/core";

import { freeSlotOf } from "../../../components/editors/family-plan";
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

const rawId = (nodeId: string | undefined): string | null =>
  nodeId === undefined ? null : nodeId.slice(nodeId.indexOf(":") + 1);

const edgeOf = (slotId: string, source: string, target: string): SlotEdge => ({
  id: `e:${slotId}`,
  kind: "slot",
  source,
  target,
});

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
      // Above the focus person a union is somebody's parents, and so is
      // one of which only the children are known.
      const role = union.rank < 0 || !known ? "parent" : "partner";
      const id = slotNodeId(role, familyId);
      const [firstChild] = union.childIds;
      const child =
        firstChild === undefined ? undefined : persons.get(firstChild);
      let beside: GraphSlot["beside"] = null;
      if (known) {
        beside = { id: known, side: "after" };
      } else if (child) {
        beside = besideAbove(builder, child);
      }
      builder.slots.push({
        beside,
        created: { familyId, kind: "partner-in-family" },
        existing: { familyId, kind: "family-partner" },
        id,
        ofPersonId: rawId(role === "parent" ? firstChild : known),
        rank: union.rank,
        role,
      });
      builder.edges.push(edgeOf(id, id, union.id));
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
      builder.slots.push({
        beside: besideAbove(builder, person),
        created: { childId: personId, kind: "parent-of" },
        existing: { kind: "parent", personId },
        id,
        ofPersonId: personId,
        rank: person.rank - 1,
        role: "parent",
      });
      builder.edges.push(edgeOf(id, id, person.id));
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
      const id = slotNodeId("sibling", familyId);
      builder.slots.push({
        beside: { id: first, side: "before" },
        created: { familyId, kind: "child-of-family" },
        existing: { familyId, kind: "family-child" },
        id,
        ofPersonId: focus.personId,
        rank: focus.rank,
        role: "sibling",
      });
      builder.edges.push(edgeOf(id, union.id, id));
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
    builder.slots.push({
      beside: after ? { id: after, side: "after" } : null,
      created: { familyId, kind: "child-of-family" },
      existing: { familyId, kind: "child", personId: focus.personId },
      id,
      ofPersonId: focus.personId,
      rank: focus.rank + 1,
      role: "child",
    });
    builder.edges.push(edgeOf(id, union.id, id));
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
  const id = slotNodeId("partner", personId);
  builder.slots.push({
    beside: { id: end, side: "after" },
    created: { kind: "partner-of", personId },
    existing: { kind: "partner", personId },
    id,
    ofPersonId: personId,
    rank: focus.rank,
    role: "partner",
  });
  builder.edges.push(
    { ...edgeOf(id, focus.id, pending.id), id: `e:${pending.id}` },
    edgeOf(id, id, pending.id)
  );
  if (own.length === 0) {
    const childId = slotNodeId("child", personId);
    builder.slots.push({
      beside: null,
      created: { kind: "child-of-person", parentId: personId },
      existing: { kind: "child", personId },
      id: childId,
      ofPersonId: personId,
      rank: focus.rank + 1,
      role: "child",
    });
    builder.edges.push(edgeOf(childId, pending.id, childId));
  }
  return pending;
};

/** Where a union stands in its row: at its left-most partner (or child). */
const anchorOf = (builder: Builder, union: GraphUnion): number => {
  const members =
    union.partnerIds.length > 0 ? union.partnerIds : union.childIds;
  return Math.min(...members.map((id) => builder.order.get(id) ?? 0));
};

/** The unions with the pending one behind those of its row it follows. */
const withPending = (builder: Builder, pending: GraphUnion): GraphUnion[] => {
  const anchor = anchorOf(builder, pending);
  const next = builder.model.unions.findIndex(
    (union) =>
      union.rank > pending.rank ||
      (union.rank === pending.rank && anchorOf(builder, union) > anchor)
  );
  const unions = [...builder.model.unions];
  unions.splice(next === -1 ? unions.length : next, 0, pending);
  return unions;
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
    unions: withPending(builder, pending),
  };
};
