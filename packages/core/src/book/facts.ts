import { ageBetween, yearOf } from "../dates";
import type { HistoricalDate } from "../dates";
import type { Sex } from "../schema";
import {
  birthOf,
  childrenOf,
  citationsFor,
  deathOf,
  displayName,
  eventsOfPerson,
  parentsOf,
  partnersOf,
  placeChain,
  principalEvent,
  siblingsOf,
} from "../snapshot";
import type { LifeEvent, PersonEvent, TreeSnapshot } from "../snapshot";
import { datePhrase, eventDate } from "./dates";
import type { StoryLocale } from "./dates";

/** A person the story names: the subject, a parent, a partner. */
export interface StoryRef {
  id: string;
  /** Full name, e.g. "Carl Gottlob Lindner". */
  name: string;
  /** Call name or first given name, e.g. "Carl". */
  short: string;
  sex: Sex;
  /** Number of the person in the book, e.g. a Kekulé number. */
  number?: number;
}

/** Where a sentence's evidence is: indices into `StoryFacts.footnotes`. */
export interface Happening {
  date: string | null;
  place: string | null;
  notes: number[];
  year: number | null;
}

export interface UnionFacts {
  spouse: StoryRef | null;
  marriage: (Happening & { age: number | null }) | null;
  /** 1-based place among the person's unions, in time. */
  ordinal: number;
  children: number;
  /** Children who died before they were five. */
  diedYoung: number;
}

export interface MoveFacts extends Happening {
  kind: "emigration" | "immigration" | "residence";
}

export interface StoryFacts {
  self: StoryRef;
  birth: Happening | null;
  /** Only when it adds to the birth: its own date or no birth at all. */
  baptism: Happening | null;
  parents: StoryRef[];
  /** "the third of seven children". */
  siblingRank: { rank: number; of: number } | null;
  occupations: string[];
  unions: UnionFacts[];
  moves: MoveFacts[];
  death:
    | (Happening & {
        age: { years: number; approximate: boolean } | null;
        cause: string | null;
      })
    | null;
  burial: Happening | null;
  /** Days between birth and baptism, when both have an exact day. */
  baptismDays: number | null;
  /** What the father worked as, to say "like his father". */
  fatherOccupations: string[];
  /** The country of the place of birth, as the tree names it. */
  country: string | null;
  /** The partner who died first, and how many years the subject lived on. */
  outlived: { spouse: StoryRef; years: number; year: number } | null;
  footnotes: string[];
}

const YOUNG_YEARS = 5;

const shortName = (snapshot: TreeSnapshot, personId: string): string =>
  displayName(snapshot, personId, "short").split(" ")[0] ??
  displayName(snapshot, personId);

export const storyRef = (
  snapshot: TreeSnapshot,
  personId: string,
  numberOf?: (personId: string) => number | undefined
): StoryRef => {
  const number = numberOf?.(personId);
  return {
    id: personId,
    name: displayName(snapshot, personId),
    short: shortName(snapshot, personId),
    sex: snapshot.persons.get(personId)?.sex ?? "U",
    ...(number === undefined ? {} : { number }),
  };
};

/** The village or town, not the church in it. */
const placeName = (
  snapshot: TreeSnapshot,
  placeId: string | null
): string | null => {
  if (!placeId) {
    return null;
  }
  const chain = placeChain(snapshot, placeId);
  return (
    chain.find((place) => place.type !== "building")?.name ??
    chain[0]?.name ??
    null
  );
};

const sortKey = (event: LifeEvent | undefined | null): number =>
  event?.dateSortMin ?? Number.MAX_SAFE_INTEGER;

type HappeningOf = (event: LifeEvent | undefined | null) => Happening | null;

/** Footnotes of a life: each citation numbered once, in order of use. */
const createNotes = (snapshot: TreeSnapshot) => {
  const footnotes: string[] = [];
  const noteIndex = new Map<string, number>();
  const notesOf = (event: LifeEvent): number[] =>
    citationsFor(snapshot, "event", event.id).map((citation) => {
      const known = noteIndex.get(citation.id);
      if (known !== undefined) {
        return known;
      }
      const source = snapshot.sources.get(citation.sourceId);
      const text = [source?.title, citation.page]
        .filter((part) => part !== undefined && part !== null && part !== "")
        .join(", ");
      footnotes.push(text);
      noteIndex.set(citation.id, footnotes.length);
      return footnotes.length;
    });
  return { footnotes, notesOf };
};

const siblingRankOf = (
  snapshot: TreeSnapshot,
  personId: string
): StoryFacts["siblingRank"] => {
  const siblings = siblingsOf(snapshot, personId);
  const all = [personId, ...siblings].toSorted(
    (a, b) => sortKey(birthOf(snapshot, a)) - sortKey(birthOf(snapshot, b))
  );
  const datedAll = all.every((id) => birthOf(snapshot, id)?.dateSortMin);
  return siblings.length > 0 && datedAll
    ? { of: all.length, rank: all.indexOf(personId) + 1 }
    : null;
};

const isMove = (type: string): type is MoveFacts["kind"] =>
  type === "residence" || type === "emigration" || type === "immigration";

/** Residences that change place, and every emigration and immigration. */
const movesOf = (
  own: readonly PersonEvent[],
  homePlace: string | null,
  happening: HappeningOf
): MoveFacts[] => {
  const moves: MoveFacts[] = [];
  let lastPlace = homePlace;
  for (const { event } of own) {
    const kind = event.type;
    if (!isMove(kind)) {
      continue;
    }
    const facts = happening(event);
    const samePlace = kind === "residence" && facts?.place === lastPlace;
    if (!facts?.place || samePlace) {
      continue;
    }
    lastPlace = facts.place;
    moves.push({ ...facts, kind });
  }
  return moves;
};

const diedYoungAmong = (
  snapshot: TreeSnapshot,
  childIds: readonly string[]
): number =>
  childIds.filter((childId) => {
    const childBorn = eventDate(birthOf(snapshot, childId));
    const childDied = eventDate(deathOf(snapshot, childId));
    const age =
      childBorn && childDied ? ageBetween(childBorn, childDied) : null;
    return age !== null && age.maxYears < YOUNG_YEARS;
  }).length;

const unionsOf = (
  snapshot: TreeSnapshot,
  personId: string,
  born: HistoricalDate | null,
  happening: HappeningOf,
  numberOf?: (personId: string) => number | undefined
): UnionFacts[] =>
  partnersOf(snapshot, personId)
    .map(({ familyId, partnerId }) => {
      const marriageEvent = (snapshot.eventsByFamily.get(familyId) ?? []).find(
        (event) => event.type === "marriage" && !event.isNegated
      );
      const childIds = childrenOf(snapshot, personId)
        .filter((child) => child.familyId === familyId)
        .map((child) => child.childId);
      const married = happening(marriageEvent);
      const marriageDate = eventDate(marriageEvent);
      const age = born && marriageDate ? ageBetween(born, marriageDate) : null;
      return {
        children: childIds.length,
        diedYoung: diedYoungAmong(snapshot, childIds),
        marriage: married
          ? { ...married, age: age && !age.approximate ? age.years : null }
          : null,
        sort: sortKey(marriageEvent),
        spouse: partnerId ? storyRef(snapshot, partnerId, numberOf) : null,
      };
    })
    .toSorted((a, b) => a.sort - b.sort)
    .map(({ sort: _sort, ...union }, index): UnionFacts => ({
      ...union,
      ordinal: index + 1,
    }));

/** The last partner, when they died at least two years before the subject. */
const outlivedOf = (
  snapshot: TreeSnapshot,
  unions: readonly UnionFacts[],
  ownDeathYear: number | null
): StoryFacts["outlived"] => {
  const last = unions.at(-1);
  if (!last?.spouse || ownDeathYear === null) {
    return null;
  }
  const spouseDeathYear = yearOf(eventDate(deathOf(snapshot, last.spouse.id)));
  if (spouseDeathYear === null || ownDeathYear - spouseDeathYear < 2) {
    return null;
  }
  return {
    spouse: last.spouse,
    year: spouseDeathYear,
    years: ownDeathYear - spouseDeathYear,
  };
};

const deathFactsOf = (
  happened: Happening | null,
  deathEvent: LifeEvent | undefined,
  born: HistoricalDate | null
): StoryFacts["death"] => {
  if (!happened) {
    return null;
  }
  const deathDate = eventDate(deathEvent);
  const age = born && deathDate ? ageBetween(born, deathDate) : null;
  return {
    ...happened,
    age: age
      ? { approximate: age.maxYears - age.minYears > 1, years: age.years }
      : null,
    cause: deathEvent?.cause?.trim() || null,
  };
};

const occupationsOf = (snapshot: TreeSnapshot, personId: string): string[] => [
  ...new Set(
    eventsOfPerson(snapshot, personId)
      .filter(
        (entry) =>
          entry.role === "principal" &&
          !entry.event.isNegated &&
          entry.event.type === "occupation"
      )
      .map((entry) => entry.event.value?.trim() ?? "")
      .filter((value) => value !== "")
  ),
];

const EXACT_DAY = 0.5;

const exact = (event: LifeEvent | undefined | null): boolean =>
  event?.dateSortMin !== null &&
  event?.dateSortMin !== undefined &&
  event.dateSortMax !== null &&
  Math.abs(event.dateSortMax - event.dateSortMin) < EXACT_DAY;

/** Days from birth to baptism, when both dates name one day. */
const daysBetween = (
  from: LifeEvent | undefined | null,
  to: LifeEvent | undefined | null
): number | null => {
  if (!(exact(from) && exact(to) && from && to)) {
    return null;
  }
  return (to.dateSortMin ?? 0) - (from.dateSortMin ?? 0);
};

/** Collects what can be told about one person, in the order of a life. */
export const collectFacts = (
  snapshot: TreeSnapshot,
  personId: string,
  locale: StoryLocale,
  numberOf?: (personId: string) => number | undefined
): StoryFacts => {
  const { footnotes, notesOf } = createNotes(snapshot);
  const happening: HappeningOf = (event) =>
    event
      ? {
          date: datePhrase(eventDate(event), locale),
          notes: notesOf(event),
          place: placeName(snapshot, event.placeId),
          year: yearOf(eventDate(event)),
        }
      : null;

  const birthEvent = principalEvent(snapshot, personId, ["birth"]);
  const baptismEvent = principalEvent(snapshot, personId, ["baptism"]);
  const bornEvent = birthOf(snapshot, personId);
  const deathEvent = deathOf(snapshot, personId);
  const burialEvent = principalEvent(snapshot, personId, ["burial"]);
  const born = eventDate(bornEvent);

  const own = eventsOfPerson(snapshot, personId).filter(
    (entry) => entry.role === "principal" && !entry.event.isNegated
  );
  const occupations = occupationsOf(snapshot, personId);
  const parentLinks = parentsOf(snapshot, personId).filter(
    (link) => link.relation === "biological" || link.relation === "unknown"
  );
  const father = parentLinks.find(
    (link) => snapshot.persons.get(link.parentId)?.sex === "M"
  );
  const moves = movesOf(
    own,
    placeName(snapshot, bornEvent?.placeId ?? null),
    happening
  );
  const unions = unionsOf(snapshot, personId, born, happening, numberOf);
  const deathFacts = happening(deathEvent);
  const burial = happening(burialEvent);
  const baptismAdds =
    baptismEvent &&
    (!birthEvent || baptismEvent.dateValue !== birthEvent.dateValue);
  const burialAdds =
    burial && (!deathFacts || burial.place !== deathFacts.place);
  return {
    baptism: baptismAdds ? happening(baptismEvent) : null,
    baptismDays: daysBetween(birthEvent, baptismEvent),
    country:
      placeChain(snapshot, bornEvent?.placeId ?? "").at(-1)?.name ?? null,
    fatherOccupations: father ? occupationsOf(snapshot, father.parentId) : [],
    birth: happening(birthEvent ?? null),
    burial: burialAdds ? burial : null,
    death: deathFactsOf(deathFacts, deathEvent, born),
    footnotes,
    moves,
    occupations,
    outlived: outlivedOf(snapshot, unions, yearOf(eventDate(deathEvent))),
    parents: parentLinks
      .slice(0, 2)
      .map((link) => storyRef(snapshot, link.parentId, numberOf)),
    self: storyRef(snapshot, personId, numberOf),
    siblingRank: siblingRankOf(snapshot, personId),
    unions,
  };
};
