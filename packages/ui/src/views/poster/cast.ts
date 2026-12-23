import { isTreatedAsLiving } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { reachTree } from "./cut";
import { withoutPersons } from "./families";
import { includeTree } from "./include";
import type { Include, IncludedTree } from "./include";
import type { PosterPart } from "./kinds";

/*
 * Who comes onto a poster and what it may say of them, settled in this one
 * place before anything is laid out (D-155). The layouts, the register and
 * the back of a plan ask here; none of them goes by the switches itself.
 */

/** Who the user lets onto a poster. */
export interface Casting {
  rootId: string;
  part: PosterPart;
  /** Who comes on besides the line of blood (`includeTree`). */
  include: Include;
  /** Only relatives this many degrees from the person (`reachTree`); null: all. */
  reach: number | null;
  /** Persons left out by hand, their families with them (`goneBy`). */
  gone: ReadonlySet<string>;
}

export interface Cast {
  /** The tree the poster is drawn from: whoever is on it, and what joins them. */
  tree: TreeSnapshot;
  /** The same with whom the user left out by hand still in it. */
  before: TreeSnapshot;
  /** `tree` however far from the person: whom the poster may name at all. */
  named: TreeSnapshot;
  /** Relatives the reach leaves out. */
  left: number;
  /** Who each switch of `Include` is about, whatever it is set to. */
  members: IncludedTree["members"];
}

/** Lets the switches choose first, then the reach, then the user's own hand. */
export const castOf = (
  snapshot: TreeSnapshot,
  { gone, include, part, reach, rootId }: Casting
): Cast => {
  const included = includeTree(snapshot, include);
  const reached = reachTree(
    included.snapshot,
    rootId,
    reach,
    part === "everyone"
  );
  const tree = withoutPersons(reached.snapshot, gone);
  return {
    before: reached.snapshot,
    left: reached.left,
    members: included.members,
    named: reach === null ? tree : withoutPersons(included.snapshot, gone),
    tree,
  };
};

/** Whether a poster may say when something happened to a person: `livingYears` off, not of the living. */
export const tellsDates = (
  snapshot: TreeSnapshot,
  personId: string,
  livingYears: boolean
): boolean => livingYears || !isTreatedAsLiving(snapshot, personId);

/** Whether it may give the day and the place, which say more than a year: never of someone marked as private. */
export const tellsDay = (
  snapshot: TreeSnapshot,
  personId: string,
  livingYears: boolean
): boolean =>
  !snapshot.persons.get(personId)?.isPrivate &&
  tellsDates(snapshot, personId, livingYears);

/** Whether a poster may tell a life in facts: only of the dead, and of no one marked as private. */
export const tellsLife = (snapshot: TreeSnapshot, personId: string): boolean =>
  tellsDay(snapshot, personId, false);
