import { colognePhonetic } from "../phonetics";
import { placeChain } from "../snapshot/selectors";
import type {
  Citation,
  Place,
  Repository,
  Source,
  TreeSnapshot,
} from "../snapshot/types";
import { identitiesOf } from "../store/merge";
import { norm } from "../tree-merge/keys";
import { keptApart, pairKey } from "./apart";
import { compareRecords, isWithinChain, keepFirst, plainName } from "./fields";
import type { MergeField, MergeKind } from "./fields";
import {
  conflict,
  informantsConflict,
  isSameCitation,
  placesConflict,
  scansOfCitation,
} from "./likeness";
import { canMergeRecords } from "./merge";

/*
 * Records entered twice. Something has to speak for two being one, and
 * nothing against it; a find is a group, since a place spelled the same can
 * be there four times. Certain are only finds in which nothing is left to
 * decide.
 */

export type DuplicateReason =
  /** The same identity or the same id in the register of places. */
  | "identity"
  /** They say the same. */
  | "same"
  /** One says more than the other, and nothing else. */
  | "less"
  /** The same words in another order. */
  | "order"
  /** The name of one is a further name of the other. */
  | "furtherName"
  | "spelling"
  | "abbreviation";

export interface DuplicateFind {
  kind: MergeKind;
  /** The record to keep first. */
  ids: string[];
  /** Nothing is left to decide: they can become one without a look. */
  certain: boolean;
  reason: DuplicateReason;
}

/** A place whose name says that it lies in another place of the tree. */
export interface InsideFind {
  placeId: string;
  insideId: string;
}

export interface Duplicates {
  finds: DuplicateFind[];
  inside: InsideFind[];
}

interface Pair {
  a: string;
  b: string;
  certain: boolean;
  reason: DuplicateReason;
}

type Verdict = Pick<Pair, "certain" | "reason"> | null;

/**
 * A record that could be any of more records than this is no hint: a
 * "Friedhof" without a town in a tree that has fifty of them.
 */
const MAX_CHOICES = 3;

const push = <K, V>(map: Map<K, V[]>, key: K, value: V): void => {
  const list = map.get(key);
  if (list) {
    list.push(value);
  } else {
    map.set(key, [value]);
  }
};

/** The finds without these records; one that names no two is none. */
const without = (
  finds: readonly DuplicateFind[],
  gone: ReadonlySet<string>
): DuplicateFind[] =>
  finds
    .map((find) => ({ ...find, ids: find.ids.filter((id) => !gone.has(id)) }))
    .filter(({ ids }) => ids.length > 1);

/**
 * The pairs as groups. Two groups become one only if nothing speaks against
 * any of their records being one with any other; a record that would fit
 * two groups is a question in both.
 */
const grouped = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  pairs: readonly Pair[],
  isOpposed: (a: string, b: string) => boolean
): DuplicateFind[] => {
  const homes = new Map<string, Set<string>>();
  const joined = new Map<Set<string>, Pair[]>();
  const apart: Pair[] = [];
  const homeOf = (id: string): Set<string> => {
    const home = homes.get(id) ?? new Set([id]);
    homes.set(id, home);
    return home;
  };
  const inOrder = pairs.toSorted(
    (a, b) => Number(b.certain) - Number(a.certain)
  );
  for (const pair of inOrder) {
    const home = homeOf(pair.a);
    const other = homeOf(pair.b);
    if (home === other) {
      push(joined, home, pair);
    } else if ([...home].some((a) => [...other].some((b) => isOpposed(a, b)))) {
      apart.push(pair);
    } else {
      for (const id of other) {
        home.add(id);
        homes.set(id, home);
      }
      for (const known of [pair, ...(joined.get(other) ?? [])]) {
        push(joined, home, known);
      }
      joined.delete(other);
    }
  }
  const open = new Set(apart.flatMap(({ a, b }) => [a, b]));
  const groups = [...joined].map(([ids, known]): DuplicateFind => {
    const weakest = known.find((pair) => !pair.certain) ?? known[0];
    return {
      certain:
        known.every((pair) => pair.certain) &&
        ![...ids].some((id) => open.has(id)),
      ids: keepFirst(snapshot, kind, [...ids]),
      kind,
      reason: weakest?.reason ?? "same",
    };
  });
  const further = apart.map(({ a, b, reason }): DuplicateFind => ({
    certain: false,
    ids: keepFirst(snapshot, kind, [a, b]),
    kind,
    reason,
  }));
  const finds = [...groups, ...further];
  const choices = new Map<string, number>();
  for (const { ids } of finds) {
    for (const id of ids) {
      choices.set(id, (choices.get(id) ?? 0) + 1);
    }
  }
  const vague = new Set(
    [...choices].flatMap(([id, count]) => (count > MAX_CHOICES ? [id] : []))
  );
  return without(finds, vague);
};

/** Compares the records that share a key, each pair once. */
const comparePairs = <Row extends { id: string }>(
  buckets: ReadonlyMap<string, readonly Row[]>,
  judge: (a: Row, b: Row) => Verdict
): Pair[] => {
  const pairs: Pair[] = [];
  const seen = new Set<string>();
  for (const rows of buckets.values()) {
    for (const [index, a] of rows.entries()) {
      for (const b of rows.slice(index + 1)) {
        const key = pairKey(a.id, b.id);
        if (a.id !== b.id && !seen.has(key)) {
          seen.add(key);
          const verdict = judge(a, b);
          if (verdict) {
            pairs.push({ a: a.id, b: b.id, ...verdict });
          }
        }
      }
    }
  }
  return pairs;
};

const NUMBERS = /\d+/gu;

const numbersIn = (text: string): string =>
  (text.match(NUMBERS) ?? []).join(" ");

const inOrder = (words: string): string =>
  words.split(" ").toSorted().join(" ");

/** Letters to change, add or leave out to make one text the other. */
const editDistance = (a: string, b: string): number => {
  let before = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 0; row < a.length; row += 1) {
    const current = [row + 1];
    for (let column = 1; column <= b.length; column += 1) {
      current.push(
        Math.min(
          (before[column] ?? 0) + 1,
          (current[column - 1] ?? 0) + 1,
          (before[column - 1] ?? 0) + (a[row] === b[column - 1] ? 0 : 1)
        )
      );
    }
    before = current;
  }
  return before.at(-1) ?? 0;
};

const MAX_EDITS = 2;
/** One letter in this many may differ, in short names. */
const LETTERS_PER_EDIT = 3;

/** Sounds alike and is written nearly alike: "Grünhayn", "Grünhain". */
const isSpelledAlike = (a: string, b: string): boolean =>
  numbersIn(a) === numbersIn(b) &&
  colognePhonetic(a) === colognePhonetic(b) &&
  editDistance(a, b) <=
    Math.min(
      MAX_EDITS,
      Math.floor(Math.min(a.length, b.length) / LETTERS_PER_EDIT)
    );

interface PlaceEntry {
  id: string;
  place: Place;
  name: string;
  furtherNames: string[];
  /** The names of the places around it, the closest one first. */
  around: string[];
  aroundIds: ReadonlySet<string>;
}

const placeEntries = (snapshot: TreeSnapshot): PlaceEntry[] =>
  [...snapshot.places.values()].map((place) => {
    const around = placeChain(snapshot, place.id).slice(1);
    return {
      around: around.map(({ name }) => plainName(name)),
      aroundIds: new Set(around.map(({ id }) => id)),
      furtherNames: (snapshot.placeNamesByPlace.get(place.id) ?? []).map(
        ({ name }) => plainName(name)
      ),
      id: place.id,
      name: plainName(place.name),
      place,
    };
  });

/** One says where it lies as the other does, or less of it. */
const areAroundAlike = (a: readonly string[], b: readonly string[]): boolean =>
  isWithinChain(a, b) || isWithinChain(b, a);

const placesOpposed =
  (apart: ReadonlySet<string>) =>
  (a: PlaceEntry, b: PlaceEntry): boolean =>
    apart.has(pairKey(a.id, b.id)) ||
    a.aroundIds.has(b.id) ||
    b.aroundIds.has(a.id) ||
    placesConflict(a.place, b.place);

type Known = Parameters<typeof identitiesOf>[0];

const sharesIdentity = (a: Known, b: Known): boolean => {
  const known = new Set(identitiesOf(a));
  return identitiesOf(b).some((identity) => known.has(identity));
};

const judgePlaces = (a: PlaceEntry, b: PlaceEntry): Verdict => {
  if (
    (a.place.govId && norm(a.place.govId) === norm(b.place.govId)) ||
    sharesIdentity(a.place, b.place)
  ) {
    return { certain: true, reason: "identity" };
  }
  if (!areAroundAlike(a.around, b.around)) {
    return null;
  }
  if (a.name === b.name) {
    const isSame = a.around.join("\n") === b.around.join("\n");
    // Two bare names may still be two places: "Neustadt" and "Neustadt".
    return {
      certain: isSame && a.around.length > 0,
      reason: isSame ? "same" : "less",
    };
  }
  if (inOrder(a.name) === inOrder(b.name)) {
    return { certain: false, reason: "order" };
  }
  if (
    a.furtherNames.some(
      (name) => name === b.name || b.furtherNames.includes(name)
    ) ||
    b.furtherNames.includes(a.name)
  ) {
    return { certain: false, reason: "furtherName" };
  }
  return isSpelledAlike(a.name, b.name)
    ? { certain: false, reason: "spelling" }
    : null;
};

const placeBuckets = (
  entries: readonly PlaceEntry[]
): Map<string, PlaceEntry[]> => {
  const buckets = new Map<string, PlaceEntry[]>();
  for (const entry of entries) {
    const { furtherNames, name, place } = entry;
    const keys = new Set<string>();
    for (const said of [name, ...furtherNames]) {
      if (said) {
        keys.add(`words|${inOrder(said)}`);
      }
    }
    const sound = colognePhonetic(name);
    if (sound) {
      keys.add(`sound|${sound}`);
    }
    if (place.govId) {
      keys.add(`gov|${norm(place.govId)}`);
    }
    for (const identity of identitiesOf(place)) {
      keys.add(`uid|${identity}`);
    }
    for (const key of keys) {
      push(buckets, key, entry);
    }
  }
  return buckets;
};

const MIN_INSIDE_LETTERS = 4;
/** Before a name they say that a place is near it or named after it. */
const NOT_INSIDE = new Set(
  "a al am an auf b bei beim bij ca cerca da de del der des do du en im ins la las le les los near nahe neben ob of on perto pres sous sur the u unter upon v von vor zu zum zur".split(
    " "
  )
);

/**
 * Places whose name names another place of the tree, "Hainsberg (Freital)",
 * and that do not lie in it yet. Only where one place comes into question.
 */
const placesInside = (
  entries: readonly PlaceEntry[],
  apart: ReadonlySet<string>
): InsideFind[] => {
  const byName = new Map<string, PlaceEntry[]>();
  for (const entry of entries) {
    if (
      entry.place.type !== "building" &&
      entry.name.length >= MIN_INSIDE_LETTERS
    ) {
      push(byName, entry.name, entry);
    }
  }
  const finds: InsideFind[] = [];
  for (const entry of entries) {
    const words = entry.name.split(" ");
    const candidates = new Set<PlaceEntry>();
    for (let from = 0; from < words.length; from += 1) {
      for (let to = from + 1; to <= words.length; to += 1) {
        const isPart = to - from < words.length;
        const follows = words[from - 1];
        if (isPart && !(follows && NOT_INSIDE.has(follows))) {
          for (const other of byName.get(words.slice(from, to).join(" ")) ??
            []) {
            candidates.add(other);
          }
        }
      }
    }
    const possible = [...candidates].filter(
      (other) =>
        other !== entry &&
        !entry.aroundIds.has(other.id) &&
        !other.aroundIds.has(entry.id) &&
        !apart.has(pairKey(entry.id, other.id)) &&
        areAroundAlike(entry.around, other.around)
    );
    const [only] = possible;
    if (only && possible.length === 1) {
      finds.push({ insideId: only.id, placeId: entry.id });
    }
  }
  return finds;
};

const findPlaces = (
  snapshot: TreeSnapshot,
  apart: ReadonlySet<string>
): Duplicates => {
  const entries = placeEntries(snapshot);
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const isOpposed = placesOpposed(apart);
  const pairs = comparePairs(placeBuckets(entries), (a, b) =>
    isOpposed(a, b) ? null : judgePlaces(a, b)
  );
  const finds = grouped(snapshot, "place", pairs, (first, second) => {
    const a = byId.get(first);
    const b = byId.get(second);
    return !a || !b || isOpposed(a, b) || !areAroundAlike(a.around, b.around);
  });
  const together = new Set(
    finds.flatMap(({ ids }) =>
      ids.flatMap((a) => ids.map((b) => pairKey(a, b)))
    )
  );
  return {
    finds,
    inside: placesInside(entries, apart).filter(
      ({ insideId, placeId }) => !together.has(pairKey(insideId, placeId))
    ),
  };
};

const repositoryNameOf = (snapshot: TreeSnapshot, source: Source): string =>
  plainName(
    source.repositoryId
      ? snapshot.repositories.get(source.repositoryId)?.name
      : null
  );

const sourcesConflict = (
  snapshot: TreeSnapshot,
  a: Source,
  b: Source
): boolean =>
  conflict(a.author, b.author) ||
  conflict(a.callNumber, b.callNumber) ||
  conflict(repositoryNameOf(snapshot, a), repositoryNameOf(snapshot, b));

/** Beside the title they tell one source from another. */
const TELLING_FIELDS: ReadonlySet<MergeField> = new Set([
  "author",
  "repository",
  "callNumber",
]);

const findSources = (
  snapshot: TreeSnapshot,
  apart: ReadonlySet<string>
): DuplicateFind[] => {
  const buckets = new Map<string, Source[]>();
  for (const source of snapshot.sources.values()) {
    const title = plainName(source.title);
    if (title) {
      push(buckets, `title|${title}`, source);
    }
    for (const identity of identitiesOf(source)) {
      push(buckets, `uid|${identity}`, source);
    }
  }
  const isOpposed = (a: Source, b: Source): boolean =>
    apart.has(pairKey(a.id, b.id)) || sourcesConflict(snapshot, a, b);
  const pairs = comparePairs(buckets, (a, b) => {
    if (isOpposed(a, b)) {
      return null;
    }
    if (sharesIdentity(a, b)) {
      return { certain: true, reason: "identity" };
    }
    const compared = compareRecords(snapshot, "source", [a.id, b.id]);
    const isSame = compared
      .filter(({ field }) => TELLING_FIELDS.has(field))
      .every(({ says: [first, second] }) => first === second);
    // A title alone, "Kirchenbuch", does not say which one.
    const isNamed = Boolean(a.author || a.callNumber || a.repositoryId);
    return {
      certain: isSame && isNamed && compared.every((entry) => !entry.differs),
      reason: isSame ? "same" : "less",
    };
  });
  return grouped(snapshot, "source", pairs, (first, second) => {
    const a = snapshot.sources.get(first);
    const b = snapshot.sources.get(second);
    return !a || !b || isOpposed(a, b);
  });
};

/** "Sächs. Staatsarchiv" for "Sächsisches Staatsarchiv", word by word. */
const isAbbreviated = (short: string, long: string): boolean => {
  const shortWords = short.toLowerCase().split(/\s+/u);
  const longWords = long.toLowerCase().split(/\s+/u);
  return (
    shortWords.length === longWords.length &&
    shortWords.some((word) => word.endsWith(".")) &&
    shortWords.every((word, index) => {
      const full = longWords[index] ?? "";
      return word.endsWith(".")
        ? word.length > 2 && full.startsWith(word.slice(0, -1))
        : plainName(word) === plainName(full);
    })
  );
};

const judgeRepositories = (a: Repository, b: Repository): Verdict => {
  const [first, second] = [plainName(a.name), plainName(b.name)];
  if (sharesIdentity(a, b)) {
    return { certain: true, reason: "identity" };
  }
  if (first === second) {
    const isPlaced =
      (Boolean(a.url) && norm(a.url) === norm(b.url)) ||
      (Boolean(a.address) && norm(a.address) === norm(b.address));
    return { certain: isPlaced, reason: isPlaced ? "same" : "less" };
  }
  if (inOrder(first) === inOrder(second)) {
    return { certain: false, reason: "order" };
  }
  if (isAbbreviated(a.name, b.name) || isAbbreviated(b.name, a.name)) {
    return { certain: false, reason: "abbreviation" };
  }
  return isSpelledAlike(first, second)
    ? { certain: false, reason: "spelling" }
    : null;
};

const findRepositories = (
  snapshot: TreeSnapshot,
  apart: ReadonlySet<string>
): DuplicateFind[] => {
  // Archives are few: all that begin alike are compared.
  const buckets = new Map<string, Repository[]>();
  for (const repository of snapshot.repositories.values()) {
    const name = plainName(repository.name);
    if (name) {
      push(buckets, `first|${name.slice(0, 2)}`, repository);
      push(buckets, `words|${inOrder(name)}`, repository);
    }
    for (const identity of identitiesOf(repository)) {
      push(buckets, `uid|${identity}`, repository);
    }
  }
  const isOpposed = (a: Repository, b: Repository): boolean =>
    apart.has(pairKey(a.id, b.id)) ||
    conflict(plainName(a.address), plainName(b.address)) ||
    conflict(a.url, b.url);
  const pairs = comparePairs(buckets, (a, b) =>
    isOpposed(a, b) ? null : judgeRepositories(a, b)
  );
  return grouped(snapshot, "repository", pairs, (first, second) => {
    const a = snapshot.repositories.get(first);
    const b = snapshot.repositories.get(second);
    return !a || !b || isOpposed(a, b);
  });
};

const findCitations = (
  snapshot: TreeSnapshot,
  apart: ReadonlySet<string>
): DuplicateFind[] => {
  const buckets = new Map<string, Citation[]>();
  for (const citation of snapshot.citations.values()) {
    const page = norm(citation.page);
    if (page) {
      push(buckets, `${citation.sourceId}|${page}`, citation);
    }
  }
  const isOpposed = (a: Citation, b: Citation): boolean =>
    apart.has(pairKey(a.id, b.id)) ||
    conflict(a.dateValue, b.dateValue) ||
    conflict(a.transcription, b.transcription) ||
    conflict(a.url, b.url) ||
    conflict(
      scansOfCitation(snapshot, a.id),
      scansOfCitation(snapshot, b.id)
    ) ||
    informantsConflict(snapshot, a, b);
  const pairs = comparePairs(buckets, (a, b) => {
    if (isOpposed(a, b)) {
      return null;
    }
    const isSame = isSameCitation(snapshot, a, b);
    return { certain: isSame, reason: isSame ? "same" : "less" };
  });
  return grouped(snapshot, "citation", pairs, (first, second) => {
    const a = snapshot.citations.get(first);
    const b = snapshot.citations.get(second);
    return !a || !b || isOpposed(a, b);
  });
};

/** Every find among places, sources, archives and citations. */
export const findDuplicates = (snapshot: TreeSnapshot): Duplicates => {
  const apart = keptApart(snapshot);
  const places = findPlaces(snapshot, apart);
  return {
    finds: [
      ...places.finds,
      ...findSources(snapshot, apart),
      ...findRepositories(snapshot, apart),
      ...findCitations(snapshot, apart),
    ],
    inside: places.inside,
  };
};

/** A record as it is about to be called, before anything is stored. */
export interface Renamed {
  kind: "place" | "source";
  id: string;
  name: string;
  /** Where the place will lie. */
  parentId?: string | null;
}

/**
 * The record that has the name already which another one is being given;
 * null where none has it, where the two cannot be one, and where so many
 * have it that it says nothing.
 */
export const namesakeOf = (
  snapshot: TreeSnapshot,
  { kind, id, name, parentId = null }: Renamed
): string | null => {
  const said = plainName(name);
  if (!said) {
    return null;
  }
  const apart = keptApart(snapshot);
  const isOther = (otherId: string, otherName: string): boolean =>
    otherId !== id &&
    plainName(otherName) === said &&
    !apart.has(pairKey(id, otherId));
  let found: string[] = [];
  if (kind === "place") {
    const place = snapshot.places.get(id);
    const namesOf = (placeId: string | null): string[] =>
      placeId
        ? placeChain(snapshot, placeId).map((entry) => plainName(entry.name))
        : [];
    const around = namesOf(parentId);
    const aroundIds = new Set(
      parentId ? placeChain(snapshot, parentId).map((entry) => entry.id) : []
    );
    found = [...snapshot.places.values()]
      .filter(
        (other) =>
          isOther(other.id, other.name) &&
          place !== undefined &&
          !aroundIds.has(other.id) &&
          !placesConflict(place, other) &&
          areAroundAlike(around, namesOf(other.parentId))
      )
      .map((other) => other.id);
  } else {
    const source = snapshot.sources.get(id);
    found = [...snapshot.sources.values()]
      .filter(
        (other) =>
          isOther(other.id, other.title) &&
          source !== undefined &&
          !sourcesConflict(snapshot, source, other)
      )
      .map((other) => other.id);
  }
  const mergeable = found.filter((otherId) =>
    canMergeRecords(snapshot, kind, [id, otherId])
  );
  return mergeable.length > MAX_CHOICES
    ? null
    : (keepFirst(snapshot, kind, mergeable)[0] ?? null);
};
