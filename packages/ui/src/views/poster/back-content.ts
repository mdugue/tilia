import {
  ancestorsOf,
  birthOf,
  childrenOf,
  deathOf,
  eventsOfPerson,
  isTreatedAsLiving,
  parentsOf,
  partnersOf,
  unionStartOf,
} from "@urahn/core";
import type { EventType, LifeEvent, TreeSnapshot } from "@urahn/core";

import type { PersonEntry } from "./back-parts";

/*
 * What the back of a folded plan says about the persons on its front:
 * whose parents no one knows yet, and the lives of the dead in a few facts.
 * All of it stands in the tree; nothing is made up around it.
 */

/** Someone on the front, as the register has them. */
export interface OnFront {
  personId: string;
  squares: string;
  years: string;
}

/** The words and formats of the page. */
export interface BackWords {
  /** "12.3.1743, Lindenau" */
  when: (event: LifeEvent) => string;
  /** What kind of event it is: "Auswanderung". */
  event: (event: LifeEvent) => string;
  name: (personId: string) => string;
  children: (count: number) => string;
  mother: string;
  father: string;
  /** The other of two parents, where the one known is neither. */
  parent: string;
}

/**
 * The persons in the order their entries stand in, since not all may find
 * room: the ancestors of `rootId` first, the nearest before the far ones,
 * then everyone else as the register has them.
 */
export const nearestFirst = (
  snapshot: TreeSnapshot,
  rootId: string,
  shown: readonly OnFront[]
): OnFront[] => {
  const above = snapshot.persons.has(rootId)
    ? ancestorsOf(snapshot, rootId)
    : new Map<string, number[]>();
  const steps = ({ personId }: OnFront): number =>
    personId === rootId
      ? 0
      : (above.get(personId)?.[0] ?? Number.MAX_SAFE_INTEGER);
  return shown.toSorted((a, b) => steps(a) - steps(b));
};

/** The parents no one has entered: a word for each that is missing. */
const missingParents = (
  snapshot: TreeSnapshot,
  personId: string,
  { mother, father, parent }: BackWords
): string[] => {
  const known = [
    ...new Set(parentsOf(snapshot, personId).map((link) => link.parentId)),
  ];
  if (known.length === 0) {
    return [father, mother];
  }
  const [only] = known;
  if (known.length > 1 || only === undefined) {
    return [];
  }
  const missing = { F: father, M: mother, U: parent, X: parent };
  return [missing[snapshot.persons.get(only)?.sex ?? "U"]];
};

/** "Weiße Flecken": everyone shown whose parents are missing, one or both. */
export const gapsOf = (
  snapshot: TreeSnapshot,
  shown: readonly OnFront[],
  words: BackWords
): PersonEntry[] =>
  shown.flatMap(({ personId, squares, years }) => {
    const lines = missingParents(snapshot, personId, words);
    return lines.length > 0
      ? [{ lines, name: words.name(personId), squares, years }]
      : [];
  });

/** Steps of a life worth a line, besides birth, weddings and death. */
const STEPS: ReadonlySet<EventType> = new Set([
  "education",
  "graduation",
  "ordination",
  "military",
  "emigration",
  "immigration",
  "naturalization",
]);

const MARKS: Partial<Record<EventType, string>> = {
  baptism: "~",
  birth: "*",
  death: "†",
};

/** "* 12.3.1743, Lindenau", or nothing where neither day nor place is known. */
const marked = (
  event: LifeEvent | undefined,
  words: BackWords
): string | null => {
  const when = event && !event.isNegated ? words.when(event) : "";
  if (!(event && when)) {
    return null;
  }
  const mark = MARKS[event.type];
  return mark ? `${mark} ${when}` : `${words.event(event)}: ${when}`;
};

/** What the user decided about who and what a poster says. */
export interface Told {
  /** Whom they left out by hand (`goneBy`): not named on the back either. */
  gone: ReadonlySet<string>;
  livingYears: boolean;
}

/** The weddings and partners, each with the day where it may be said. */
const unionsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  words: BackWords,
  { gone, livingYears }: Told
): string[] =>
  partnersOf(snapshot, personId).flatMap(({ familyId, partnerId }) => {
    if (!partnerId || gone.has(partnerId)) {
      return [];
    }
    const wedding = unionStartOf(snapshot, familyId);
    if (wedding?.type !== "marriage") {
      return [];
    }
    const open =
      !snapshot.persons.get(partnerId)?.isPrivate &&
      (livingYears || !isTreatedAsLiving(snapshot, partnerId));
    return [
      `∞ ${[words.name(partnerId), open ? words.when(wedding) : ""]
        .filter(Boolean)
        .join(", ")}`,
    ];
  });

const occupationsOf = (events: readonly LifeEvent[]): string | null => {
  const named = events.flatMap(({ type, value }) =>
    type === "occupation" && value ? [value] : []
  );
  // "Ingenieur" says nothing more beside "Ingenieur im Sachsenwerk".
  const told = [...new Set(named)].filter(
    (value) => !named.some((other) => other !== value && other.includes(value))
  );
  return told.length > 0 ? told.join(", ") : null;
};

/** A life in a few facts, one a line. */
const factsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  words: BackWords,
  told: Told
): string[] => {
  const events = eventsOfPerson(snapshot, personId).flatMap(({ event, role }) =>
    role === "principal" && !event.isNegated ? [event] : []
  );
  const steps = events.flatMap((event) => {
    const said = [event.value ?? "", words.when(event)].filter(Boolean);
    return STEPS.has(event.type) && said.length > 0
      ? [`${words.event(event)}: ${said.join(", ")}`]
      : [];
  });
  const children = new Set(
    childrenOf(snapshot, personId).map(({ childId }) => childId)
  ).size;
  return [
    marked(birthOf(snapshot, personId), words),
    occupationsOf(events),
    ...steps,
    ...unionsOf(snapshot, personId, words, told),
    children > 0 ? words.children(children) : null,
    marked(deathOf(snapshot, personId), words),
  ].filter((line) => line !== null);
};

/** Fewer facts than this say no more than the front does. */
const FEWEST_FACTS = 3;

/** The lives of the dead shown on the front; the living and whoever is marked as private are left out. */
export const livesOf = (
  snapshot: TreeSnapshot,
  shown: readonly OnFront[],
  words: BackWords,
  told: Told
): PersonEntry[] =>
  shown.flatMap(({ personId, squares, years }) => {
    if (
      isTreatedAsLiving(snapshot, personId) ||
      snapshot.persons.get(personId)?.isPrivate
    ) {
      return [];
    }
    const lines = factsOf(snapshot, personId, words, told);
    return lines.length >= FEWEST_FACTS
      ? [{ lines, name: words.name(personId), squares, years }]
      : [];
  });
