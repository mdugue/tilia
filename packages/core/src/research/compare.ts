import { dateToColumns, fromCanonical } from "../dates";
import { colognePhonetic } from "../phonetics";
import { spanOfEvent } from "../sanity/context";
import {
  isCloselyDated,
  isUnknownName,
  livedApart,
  sexesConflict,
  yearRangeOf,
  yearsClose,
  yearsConflict,
} from "../sanity/likeness";
import type { YearRange } from "../sanity/likeness";
import {
  birthOf,
  childrenOf,
  comparableSex,
  deathOf,
  parentsOf,
  partnersOf,
  siblingsOf,
} from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import type {
  RecordPerson,
  RecordRelative,
  ResearchFact,
  ResearchRecord,
  ResearchRelation,
} from "./types";

const WORDS = /[\s-]+/u;
/** A parent this young is a mistake somewhere, not a parent. */
const YOUNGEST_PARENT = 12;
/** A child may be born after the father died, but not years later. */
const YEARS_AFTER_DEATH = 1;

interface Years {
  birth: YearRange | null;
  death: YearRange | null;
}

/** The years a canonical date may mean; an open side is infinite. */
const yearsOfFact = ({ date }: ResearchFact): YearRange | null => {
  if (!date) {
    return null;
  }
  return yearRangeOf(
    spanOfEvent({
      ...dateToColumns(fromCanonical(date)),
      id: "",
      isNegated: false,
    })
  );
};

const yearsOfRecord = (person: RecordPerson): Years => ({
  birth: yearsOfFact(person.birth),
  death: yearsOfFact(person.death),
});

const yearsInTree = (snapshot: TreeSnapshot, personId: string): Years => {
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  return {
    birth: birth ? yearRangeOf(spanOfEvent(birth)) : null,
    death: death ? yearRangeOf(spanOfEvent(death)) : null,
  };
};

const soundsOf = (names: string | null): string[] =>
  (names ?? "")
    .split(WORDS)
    .map((word) => colognePhonetic(word))
    .filter(Boolean);

/** The same name by its sound, any one of several; `null`: one is unknown. */
const soundsAlike = (a: string | null, b: string | null): boolean | null => {
  if (isUnknownName(a) || isUnknownName(b)) {
    return null;
  }
  const sounds = new Set(soundsOf(a));
  return soundsOf(b).some((sound) => sounds.has(sound));
};

const speaksAgainst = (
  snapshot: TreeSnapshot,
  personId: string,
  entry: RecordPerson
): boolean => {
  const here = yearsInTree(snapshot, personId);
  const there = yearsOfRecord(entry);
  return (
    sexesConflict(comparableSex(snapshot, personId), entry.sex) ||
    yearsConflict(here.birth, there.birth) ||
    yearsConflict(here.death, there.death) ||
    livedApart(here, there)
  );
};

/**
 * Whether a relative in the tree is the one the entry names. Being the same
 * relative of the same person says most of it, so a given name that sounds
 * alike is enough: a wife often stands in a tree with her married name.
 */
const isSameRelative = (
  snapshot: TreeSnapshot,
  personId: string,
  entry: RecordPerson
): boolean =>
  !speaksAgainst(snapshot, personId, entry) &&
  (snapshot.namesByPerson.get(personId) ?? []).some(
    (name) =>
      soundsAlike(name.given, entry.given) ??
      soundsAlike(name.surname, entry.surname) ??
      false
  );

/** The persons who are this to the person in the tree. */
const TREE_RELATIVES: Record<
  ResearchRelation,
  (snapshot: TreeSnapshot, personId: string) => string[]
> = {
  child: (snapshot, personId) =>
    childrenOf(snapshot, personId).map((link) => link.childId),
  parent: (snapshot, personId) =>
    parentsOf(snapshot, personId).map((link) => link.parentId),
  partner: (snapshot, personId) =>
    partnersOf(snapshot, personId).flatMap((link) => link.partnerId ?? []),
  sibling: siblingsOf,
};

/** The relative in the tree an entry's relative stands for, if they are there. */
export const counterpartOf = (
  snapshot: TreeSnapshot,
  personId: string,
  { person, relation }: RecordRelative
): string | null =>
  TREE_RELATIVES[relation](snapshot, personId).find((id) =>
    isSameRelative(snapshot, id, person)
  ) ?? null;

/** Someone in the tree, not tied to the person, who seems to be the same. */
const elsewhereInTree = (
  snapshot: TreeSnapshot,
  entry: RecordPerson
): string | null => {
  const { birth } = yearsOfRecord(entry);
  if (!isCloselyDated(birth)) {
    return null;
  }
  const surname = colognePhonetic(entry.surname ?? "");
  // What costs least comes first: a tree may hold thousands of persons.
  for (const personId of snapshot.persons.keys()) {
    const namesakes = (snapshot.namesByPerson.get(personId) ?? []).filter(
      (name) => surname !== "" && name.cologneSurname === surname
    );
    if (
      namesakes.length > 0 &&
      yearsClose(yearsInTree(snapshot, personId).birth, birth) &&
      namesakes.some((name) => soundsAlike(name.given, entry.given)) &&
      !speaksAgainst(snapshot, personId, entry)
    ) {
      return personId;
    }
  }
  return null;
};

/** The parent the tree has where the entry names another. */
const parentInPlaceOf = (
  snapshot: TreeSnapshot,
  personId: string,
  { person, relation }: RecordRelative
): string | null => {
  if (relation !== "parent") {
    return null;
  }
  const parents = TREE_RELATIVES.parent(snapshot, personId);
  const sameSex = parents.find(
    (id) => person.sex !== "U" && comparableSex(snapshot, id) === person.sex
  );
  return sameSex ?? (parents.length > 1 ? (parents[0] ?? null) : null);
};

export const RESEARCH_DOUBTS = ["parent_age", "parent_dead", "apart"] as const;
/** A reason in the dates why two persons cannot be what an entry says. */
export type ResearchDoubt = (typeof RESEARCH_DOUBTS)[number];

const parentDoubts = (parent: Years, child: Years): ResearchDoubt[] => {
  const doubts: ResearchDoubt[] = [];
  if (!child.birth) {
    return doubts;
  }
  if (parent.birth && child.birth[1] - parent.birth[0] < YOUNGEST_PARENT) {
    doubts.push("parent_age");
  }
  if (parent.death && child.birth[0] > parent.death[1] + YEARS_AFTER_DEATH) {
    doubts.push("parent_dead");
  }
  return doubts;
};

const doubtsAbout = (
  snapshot: TreeSnapshot,
  personId: string,
  { person, relation }: RecordRelative
): ResearchDoubt[] => {
  const here = yearsInTree(snapshot, personId);
  const there = yearsOfRecord(person);
  if (relation === "parent") {
    return parentDoubts(there, here);
  }
  if (relation === "child") {
    return parentDoubts(here, there);
  }
  return relation === "partner" && livedApart(here, there) ? ["apart"] : [];
};

/** A relative an entry names and the tree does not have at this person. */
export interface ResearchFinding {
  relative: RecordRelative;
  /**
   * `new`: can be taken over. `elsewhere`: `personId` in the tree seems to
   * be them, only not tied to the person. `contradicts`: the tree has
   * `personId` in their place.
   */
  state: "new" | "elsewhere" | "contradicts";
  personId: string | null;
  doubts: ResearchDoubt[];
}

/**
 * What an entry knows about the family that the tree does not. Decided by
 * names and dates alone, without a model: the same entry and the same tree
 * always give the same list.
 */
export const findingsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  record: ResearchRecord
): ResearchFinding[] =>
  record.relatives.flatMap((relative): ResearchFinding[] => {
    if (counterpartOf(snapshot, personId, relative) !== null) {
      return [];
    }
    const doubts = doubtsAbout(snapshot, personId, relative);
    const inPlace = parentInPlaceOf(snapshot, personId, relative);
    if (inPlace) {
      return [{ doubts, personId: inPlace, relative, state: "contradicts" }];
    }
    const elsewhere = elsewhereInTree(snapshot, relative.person);
    return [
      {
        doubts,
        personId: elsewhere,
        relative,
        state: elsewhere ? "elsewhere" : "new",
      },
    ];
  });
