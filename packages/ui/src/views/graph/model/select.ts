import type { TreeSnapshot } from "@urahn/core";

import { EMPTY, openedByHand, unionNodeId } from "./types";
import type { GraphModelOptions } from "./types";

export interface Visit {
  rank: number;
  /** Generations this person may still open upwards / downwards. */
  up: number;
  down: number;
}

export interface Selection {
  /** Shown persons in first-visit order. */
  visits: Map<string, Visit>;
  /** Shown unions in first-visit order. */
  families: Set<string>;
}

interface Context extends Selection {
  snapshot: TreeSnapshot;
  options: GraphModelOptions;
  queue: string[];
}

const visit = (
  ctx: Context,
  personId: string,
  rank: number,
  up = 0,
  down = 0
): void => {
  if (!ctx.snapshot.persons.has(personId)) {
    return;
  }
  const known = ctx.visits.get(personId);
  if (!known) {
    ctx.visits.set(personId, { down, rank, up });
    ctx.queue.push(personId);
    return;
  }
  if (up > known.up || down > known.down) {
    known.up = Math.max(known.up, up);
    known.down = Math.max(known.down, down);
    ctx.queue.push(personId);
  }
};

const visitChildren = (
  ctx: Context,
  familyId: string,
  rank: number,
  down = 0
): void => {
  for (const child of ctx.snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
    visit(ctx, child.childId, rank + 1, 0, down);
  }
};

/**
 * Every union joins the tree here, so children opened at the union's own
 * handle come with it, however the union came to be shown.
 */
const showUnion = (ctx: Context, familyId: string, rank: number): void => {
  if (ctx.families.has(familyId)) {
    return;
  }
  ctx.families.add(familyId);
  if (openedByHand(ctx.options, "down", unionNodeId(familyId))) {
    visitChildren(ctx, familyId, rank);
  }
};

const addUnion = (ctx: Context, familyId: string, rank: number): void => {
  showUnion(ctx, familyId, rank);
  for (const partner of ctx.snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
    visit(ctx, partner.personId, rank);
  }
};

const openParents = (ctx: Context, personId: string, self: Visit): void => {
  const budget = Math.max(self.up - 1, 0);
  for (const { familyId } of ctx.snapshot.familiesByChild.get(personId) ??
    EMPTY) {
    showUnion(ctx, familyId, self.rank - 1);
    for (const partner of ctx.snapshot.partnersByFamily.get(familyId) ??
      EMPTY) {
      visit(ctx, partner.personId, self.rank - 1, budget);
    }
    const ownSiblings =
      ctx.options.editing === true && personId === ctx.options.focusId;
    if (ctx.options.includeSiblings === true || ownSiblings) {
      for (const child of ctx.snapshot.childrenByFamily.get(familyId) ??
        EMPTY) {
        visit(ctx, child.childId, self.rank);
      }
    }
  }
};

const openChildren = (ctx: Context, personId: string, self: Visit): void => {
  const budget = Math.max(self.down - 1, 0);
  for (const familyId of ctx.snapshot.familiesByPartner.get(personId) ??
    EMPTY) {
    addUnion(ctx, familyId, self.rank);
    visitChildren(ctx, familyId, self.rank, budget);
  }
};

const openUnions = (ctx: Context, personId: string, self: Visit): void => {
  for (const familyId of ctx.snapshot.familiesByPartner.get(personId) ??
    EMPTY) {
    addUnion(ctx, familyId, self.rank);
  }
};

const processPerson = (ctx: Context, personId: string): void => {
  const self = ctx.visits.get(personId);
  if (!self) {
    return;
  }
  if (self.up > 0 || openedByHand(ctx.options, "up", personId)) {
    openParents(ctx, personId, self);
  }
  // Children opened by hand wait for `openHandBranches`.
  if (self.down > 0) {
    openChildren(ctx, personId, self);
  }
  if (ctx.options.includePartners || personId === ctx.options.focusId) {
    openUnions(ctx, personId, self);
  }
};

const drain = (ctx: Context): void => {
  // The queue grows while it is walked; the iterator picks that up.
  for (const personId of ctx.queue) {
    processPerson(ctx, personId);
  }
  ctx.queue.length = 0;
};

const hasShownChild = (ctx: Context, familyId: string): boolean =>
  (ctx.snapshot.childrenByFamily.get(familyId) ?? EMPTY).some((child) =>
    ctx.visits.has(child.childId)
  );

/**
 * Adds every union that links two shown persons as parent and child, so a
 * relationship between visible persons is never left undrawn (implex).
 */
const addInducedUnions = (ctx: Context): boolean => {
  let changed = false;
  for (const [personId, self] of ctx.visits) {
    for (const familyId of ctx.snapshot.familiesByPartner.get(personId) ??
      EMPTY) {
      if (!ctx.families.has(familyId) && hasShownChild(ctx, familyId)) {
        addUnion(ctx, familyId, self.rank);
        changed = true;
      }
    }
  }
  return changed;
};

/**
 * A person's children opened by hand: those of every union that shows none
 * of its children yet. A union with a shown child (the parents of someone
 * in the tree) opens its other children at its own handle.
 */
const openHandBranches = (ctx: Context): boolean => {
  const before = ctx.visits.size + ctx.families.size;
  for (const [personId, self] of ctx.visits) {
    if (self.down > 0 || !openedByHand(ctx.options, "down", personId)) {
      continue;
    }
    for (const familyId of ctx.snapshot.familiesByPartner.get(personId) ??
      EMPTY) {
      if (!hasShownChild(ctx, familyId)) {
        addUnion(ctx, familyId, self.rank);
        visitChildren(ctx, familyId, self.rank);
      }
    }
  }
  return ctx.visits.size + ctx.families.size > before;
};

/** Chooses the persons and unions around the focus person. */
export const selectNeighbourhood = (
  snapshot: TreeSnapshot,
  options: GraphModelOptions
): Selection => {
  const ctx: Context = {
    families: new Set(),
    options,
    queue: [],
    snapshot,
    visits: new Map(),
  };
  visit(ctx, options.focusId, 0, options.up, options.down);
  let changed = true;
  while (changed) {
    drain(ctx);
    const induced = addInducedUnions(ctx);
    changed = openHandBranches(ctx) || induced;
  }
  return { families: ctx.families, visits: ctx.visits };
};

/** Everybody who can be reached from a person, with all of their families. */
export const selectConnected = (
  snapshot: TreeSnapshot,
  startId: string
): Selection => {
  const families = new Set<string>();
  const visits = new Map<string, Visit>();
  const reach = (personId: string, rank: number): void => {
    if (snapshot.persons.has(personId) && !visits.has(personId)) {
      visits.set(personId, { down: 0, rank, up: 0 });
    }
  };
  const gather = (familyId: string, rank: number): void => {
    if (families.has(familyId)) {
      return;
    }
    families.add(familyId);
    for (const { personId } of snapshot.partnersByFamily.get(familyId) ??
      EMPTY) {
      reach(personId, rank);
    }
    for (const { childId } of snapshot.childrenByFamily.get(familyId) ??
      EMPTY) {
      reach(childId, rank + 1);
    }
  };
  reach(startId, 0);
  // Those who are found are walked through in turn.
  for (const [personId, { rank }] of visits) {
    for (const { familyId } of snapshot.familiesByChild.get(personId) ??
      EMPTY) {
      gather(familyId, rank - 1);
    }
    for (const familyId of snapshot.familiesByPartner.get(personId) ?? EMPTY) {
      gather(familyId, rank);
    }
  }
  return { families, visits };
};
