import type { TreeSnapshot } from "@tilia/core";

import { branchKey } from "./types";
import type { BranchDirection, GraphModelOptions } from "./types";

export interface Visit {
  rank: number;
  /** Generations this person may still open upwards / downwards. */
  up: number;
  down: number;
  parentsExpanded: boolean;
  childrenExpanded: boolean;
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

const EMPTY: readonly never[] = [];
const NO_KEYS: ReadonlySet<string> = new Set();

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
    ctx.visits.set(personId, {
      childrenExpanded: false,
      down,
      parentsExpanded: false,
      rank,
      up,
    });
    ctx.queue.push(personId);
    return;
  }
  if (up > known.up || down > known.down) {
    known.up = Math.max(known.up, up);
    known.down = Math.max(known.down, down);
    ctx.queue.push(personId);
  }
};

const addUnion = (ctx: Context, familyId: string, rank: number): void => {
  ctx.families.add(familyId);
  for (const partner of ctx.snapshot.partnersByFamily.get(familyId) ?? EMPTY) {
    visit(ctx, partner.personId, rank);
  }
};

const isOpen = (
  ctx: Context,
  direction: BranchDirection,
  personId: string,
  budget: number
): boolean => {
  const key = branchKey(direction, personId);
  if ((ctx.options.collapsed ?? NO_KEYS).has(key)) {
    return false;
  }
  return budget > 0 || (ctx.options.expanded ?? NO_KEYS).has(key);
};

const openParents = (ctx: Context, personId: string, self: Visit): void => {
  const links = ctx.snapshot.familiesByChild.get(personId) ?? EMPTY;
  self.parentsExpanded = links.length > 0;
  const budget = Math.max(self.up - 1, 0);
  for (const { familyId } of links) {
    ctx.families.add(familyId);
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
    for (const child of ctx.snapshot.childrenByFamily.get(familyId) ?? EMPTY) {
      self.childrenExpanded = true;
      visit(ctx, child.childId, self.rank + 1, 0, budget);
    }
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
  if (isOpen(ctx, "up", personId, self.up)) {
    openParents(ctx, personId, self);
  }
  if (isOpen(ctx, "down", personId, self.down)) {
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
  do {
    drain(ctx);
  } while (addInducedUnions(ctx));
  return { families: ctx.families, visits: ctx.visits };
};
