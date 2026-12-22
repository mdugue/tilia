import { groupBy, pushTo } from "../collections";
import { colognePhonetic, editDistance } from "../phonetics";
import { placeChain } from "../snapshot/selectors";
import type {
  Place,
  Repository,
  Source,
  TreeSnapshot,
} from "../snapshot/types";
import { identitiesOf } from "../store/merge";
import { norm } from "../tree-merge/keys";
import { keptApart, pairKey } from "./apart";
import { isWithinChain, keepFirst, plainName, saysOf } from "./fields";
import type { MergeField, MergeKind } from "./fields";
import {
  citationEntry,
  citationsConflict,
  isAtOdds,
  isSameCitation,
  placesConflict,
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

/** Whether the user called the two different. */
type IsApart = (a: { id: string }, b: { id: string }) => boolean;

const apartIn = (snapshot: TreeSnapshot): IsApart => {
  const apart = keptApart(snapshot);
  return (a, b) => apart.size > 0 && apart.has(pairKey(a.id, b.id));
};

type Verdict = Pick<Pair, "certain" | "reason"> | null;

/**
 * A record that could be any of more records than this is no hint: a
 * "Friedhof" without a town in a tree that has fifty of them.
 */
const MAX_CHOICES = 3;

/** The finds without these records; one that names no two is none. */
const without = (
  finds: readonly DuplicateFind[],
  gone: ReadonlySet<string>
): DuplicateFind[] =>
  finds
    .map((find) => ({ ...find, ids: find.ids.filter((id) => !gone.has(id)) }))
    .filter(({ ids }) => ids.length > 1);

/** How the records of one kind are searched for some that are one. */
interface Search<Entry extends { id: string }> {
  kind: MergeKind;
  entries: readonly Entry[];
  /** Only records that share one of these are compared. */
  keysOf: (entry: Entry) => Iterable<string>;
  /** The same for records alike in all that tells them apart. */
  exactOf: (entry: Entry) => string;
  /** Something speaks against the two being one. */
  isOpposed: (a: Entry, b: Entry) => boolean;
  /** Keeps two out of one group that may still be a question of their own. */
  isQuestion?: (a: Entry, b: Entry) => boolean;
  /** What speaks for two that nothing speaks against. */
  judge: (a: Entry, b: Entry) => Verdict;
}

/**
 * So many records under one key are compared only with those exactly like
 * them: what hundreds are called says nothing, and each would be compared
 * with each.
 */
const MAX_SHARING = 200;

/** Compares the records that share a key; each two that match, once. */
const matchingPairs = <Entry extends { id: string }>({
  entries,
  exactOf,
  isOpposed,
  judge,
  keysOf,
}: Search<Entry>): Pair[] => {
  const buckets = new Map<string, Entry[]>();
  for (const entry of entries) {
    for (const key of new Set(keysOf(entry))) {
      pushTo(buckets, key, entry);
    }
  }
  const pairs = new Map<string, Pair>();
  const isMatch = (a: Entry, b: Entry): boolean => {
    const verdict = isOpposed(a, b) ? null : judge(a, b);
    if (verdict) {
      pairs.set(pairKey(a.id, b.id), { a: a.id, b: b.id, ...verdict });
    }
    return verdict !== null;
  };
  for (const sharing of buckets.values()) {
    if (sharing.length <= MAX_SHARING) {
      for (const [index, a] of sharing.entries()) {
        for (const b of sharing.slice(index + 1)) {
          isMatch(a, b);
        }
      }
    } else {
      for (const alike of groupBy(sharing, exactOf).values()) {
        // One stands for all it matches; those it does not match go on.
        let left = alike;
        for (
          let round = 0;
          round < MAX_SHARING && left.length > 1;
          round += 1
        ) {
          const [first, ...others] = left;
          left = first ? others.filter((other) => !isMatch(first, other)) : [];
        }
      }
    }
  }
  return [...pairs.values()];
};

interface Group {
  ids: Set<string>;
  pairs: Pair[];
  /** Groups found to have a record that cannot be one with one of these. */
  opposed: Set<Group>;
}

/**
 * The records that are probably one, as groups. Two groups become one only
 * if nothing speaks against any of their records being one with any other;
 * a record that would fit two groups is a question in both.
 */
const findAmong = <Entry extends { id: string }>(
  snapshot: TreeSnapshot,
  search: Search<Entry>
): DuplicateFind[] => {
  const { entries, isOpposed, isQuestion, kind } = search;
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const groupOf = new Map<string, Group>();
  const homeOf = (id: string): Group => {
    const home = groupOf.get(id) ?? {
      ids: new Set([id]),
      opposed: new Set<Group>(),
      pairs: [],
    };
    groupOf.set(id, home);
    return home;
  };
  const areOpposed = (one: Group, other: Group): boolean => {
    // Groups only grow, so what was opposed once stays so.
    if (one.opposed.has(other) || other.opposed.has(one)) {
      return true;
    }
    const others = [...other.ids].flatMap((id) => byId.get(id) ?? []);
    const found = [...one.ids].some((id) => {
      const a = byId.get(id);
      return (
        a !== undefined &&
        others.some((b) => isOpposed(a, b) || isQuestion?.(a, b))
      );
    });
    if (found) {
      one.opposed.add(other);
    }
    return found;
  };
  const apart: Pair[] = [];
  for (const pair of matchingPairs(search).toSorted(
    (a, b) => Number(b.certain) - Number(a.certain)
  )) {
    const home = homeOf(pair.a);
    const other = homeOf(pair.b);
    if (home === other) {
      home.pairs.push(pair);
    } else if (areOpposed(home, other)) {
      apart.push(pair);
    } else {
      for (const id of other.ids) {
        home.ids.add(id);
        groupOf.set(id, home);
      }
      home.pairs = [...home.pairs, ...other.pairs, pair];
    }
  }
  const open = new Set(apart.flatMap(({ a, b }) => [a, b]));
  const groups = [...new Set(groupOf.values())].map(
    ({ ids, pairs }): DuplicateFind => ({
      certain:
        pairs.every((pair) => pair.certain) &&
        ![...ids].some((id) => open.has(id)),
      ids: [...ids],
      kind,
      reason:
        (pairs.find((pair) => !pair.certain) ?? pairs[0])?.reason ?? "same",
    })
  );
  const further = apart.map(({ a, b, reason }): DuplicateFind => ({
    certain: false,
    ids: [a, b],
    kind,
    reason,
  }));
  const finds = [...groups, ...further].filter(({ ids }) => ids.length > 1);
  const choices = new Map<string, number>();
  for (const { ids } of finds) {
    for (const id of ids) {
      choices.set(id, (choices.get(id) ?? 0) + 1);
    }
  }
  const vague = new Set(
    [...choices].flatMap(([id, count]) => (count > MAX_CHOICES ? [id] : []))
  );
  return without(finds, vague).map((find) => ({
    ...find,
    ids: keepFirst(snapshot, kind, find.ids),
  }));
};

const NUMBERS = /\d+/gu;

const numbersIn = (text: string): string =>
  (text.match(NUMBERS) ?? []).join(" ");

const inOrder = (words: string): string =>
  words.split(" ").toSorted().join(" ");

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

const placeEntry = (snapshot: TreeSnapshot, place: Place): PlaceEntry => {
  const around = place.parentId ? placeChain(snapshot, place.parentId) : [];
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
};

/** One says where it lies as the other does, or less of it. */
const areAroundAlike = (a: readonly string[], b: readonly string[]): boolean =>
  isWithinChain(a, b) || isWithinChain(b, a);

const placesOpposed = (a: PlaceEntry, b: PlaceEntry): boolean =>
  a.aroundIds.has(b.id) ||
  b.aroundIds.has(a.id) ||
  placesConflict(a.place, b.place);

type Known = Parameters<typeof identitiesOf>[0];

const sharesIdentity = (a: Known, b: Known): boolean => {
  const known = new Set(identitiesOf(a));
  return identitiesOf(b).some((identity) => known.has(identity));
};

/** The coordinates differ, if only a little: one of them is to be chosen. */
const arePlacedApart = (a: Place, b: Place): boolean =>
  a.lat !== null && b.lat !== null && !(a.lat === b.lat && a.lng === b.lng);

const judgePlaces = (a: PlaceEntry, b: PlaceEntry): Verdict => {
  const isSettled = !arePlacedApart(a.place, b.place);
  if (
    (a.place.govId && norm(a.place.govId) === norm(b.place.govId)) ||
    sharesIdentity(a.place, b.place)
  ) {
    return { certain: isSettled, reason: "identity" };
  }
  if (!areAroundAlike(a.around, b.around)) {
    return null;
  }
  if (a.name === b.name) {
    const isSame = a.around.join("\n") === b.around.join("\n");
    // Two bare names may still be two places: "Neustadt" and "Neustadt".
    return {
      certain: isSettled && isSame && a.around.length > 0,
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

const placeKeys = ({ furtherNames, name, place }: PlaceEntry): string[] => {
  const sound = colognePhonetic(name);
  return [
    ...[name, ...furtherNames].flatMap((said) =>
      said ? [`words|${inOrder(said)}`] : []
    ),
    ...(sound ? [`sound|${sound}`] : []),
    ...(place.govId ? [`gov|${norm(place.govId)}`] : []),
    ...identitiesOf(place).map((identity) => `uid|${identity}`),
  ];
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
  isApart: IsApart
): InsideFind[] => {
  const byName = groupBy(entries, ({ name, place }) =>
    place.type !== "building" && name.length >= MIN_INSIDE_LETTERS ? name : null
  );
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
        !isApart(entry, other) &&
        areAroundAlike(entry.around, other.around)
    );
    const [only] = possible;
    if (only && possible.length === 1) {
      finds.push({ insideId: only.id, placeId: entry.id });
    }
  }
  return finds;
};

const findPlaces = (snapshot: TreeSnapshot, isApart: IsApart): Duplicates => {
  const entries = [...snapshot.places.values()].map((place) =>
    placeEntry(snapshot, place)
  );
  const finds = findAmong(snapshot, {
    entries,
    exactOf: ({ around, name }) => [name, ...around].join("\n"),
    isOpposed: (a, b) => isApart(a, b) || placesOpposed(a, b),
    isQuestion: (a, b) => !areAroundAlike(a.around, b.around),
    judge: judgePlaces,
    keysOf: placeKeys,
    kind: "place",
  });
  const findsWith = new Map<string, DuplicateFind[]>();
  for (const find of finds) {
    for (const id of find.ids) {
      pushTo(findsWith, id, find);
    }
  }
  return {
    finds,
    inside: placesInside(entries, isApart).filter(
      ({ insideId, placeId }) =>
        !findsWith.get(placeId)?.some(({ ids }) => ids.includes(insideId))
    ),
  };
};

interface SourceEntry {
  id: string;
  source: Source;
  title: string;
  says: ReturnType<typeof saysOf>;
  repository: string;
}

const sourceEntry = (snapshot: TreeSnapshot, source: Source): SourceEntry => ({
  id: source.id,
  repository: plainName(
    source.repositoryId
      ? snapshot.repositories.get(source.repositoryId)?.name
      : null
  ),
  says: saysOf(snapshot, "source", source),
  source,
  title: plainName(source.title),
});

const sourcesConflict = (a: SourceEntry, b: SourceEntry): boolean =>
  isAtOdds(a.says.get("author"), b.says.get("author")) ||
  isAtOdds(a.says.get("callNumber"), b.says.get("callNumber")) ||
  isAtOdds(a.repository, b.repository);

/** Beside the title they tell one source from another. */
const TELLING_FIELDS = [
  "author",
  "repository",
  "callNumber",
] as const satisfies MergeField[];

const judgeSources = (a: SourceEntry, b: SourceEntry): Verdict => {
  if (sharesIdentity(a.source, b.source)) {
    return { certain: true, reason: "identity" };
  }
  const isSame = TELLING_FIELDS.every(
    (field) => a.says.get(field) === b.says.get(field)
  );
  // A title alone, "Kirchenbuch", does not say which one.
  const isNamed = TELLING_FIELDS.some((field) => a.says.get(field));
  const differs = [...a.says].some(([field, said]) =>
    isAtOdds(said, b.says.get(field))
  );
  return {
    certain: isSame && isNamed && !differs,
    reason: isSame ? "same" : "less",
  };
};

const findSources = (
  snapshot: TreeSnapshot,
  isApart: IsApart
): DuplicateFind[] =>
  findAmong(snapshot, {
    entries: [...snapshot.sources.values()].map((source) =>
      sourceEntry(snapshot, source)
    ),
    exactOf: ({ says, title }) =>
      [title, ...TELLING_FIELDS.map((field) => says.get(field))].join("\n"),
    isOpposed: (a, b) => isApart(a, b) || sourcesConflict(a, b),
    judge: judgeSources,
    keysOf: ({ source, title }) => [
      ...(title ? [`title|${title}`] : []),
      ...identitiesOf(source).map((identity) => `uid|${identity}`),
    ],
    kind: "source",
  });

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

const repositoriesConflict = (a: Repository, b: Repository): boolean =>
  isAtOdds(plainName(a.address), plainName(b.address)) ||
  isAtOdds(norm(a.url), norm(b.url));

const findRepositories = (
  snapshot: TreeSnapshot,
  isApart: IsApart
): DuplicateFind[] =>
  findAmong(snapshot, {
    entries: [...snapshot.repositories.values()],
    exactOf: ({ name }) => plainName(name),
    isOpposed: (a, b) => isApart(a, b) || repositoriesConflict(a, b),
    judge: judgeRepositories,
    // Archives are few: all that begin alike are compared.
    keysOf: (repository) => {
      const name = plainName(repository.name);
      return [
        ...(name
          ? [`first|${name.slice(0, 2)}`, `words|${inOrder(name)}`]
          : []),
        ...identitiesOf(repository).map((identity) => `uid|${identity}`),
      ];
    },
    kind: "repository",
  });

const findCitations = (
  snapshot: TreeSnapshot,
  isApart: IsApart
): DuplicateFind[] =>
  [...snapshot.citationsBySource.values()].flatMap((citations) =>
    citations.length < 2
      ? []
      : findAmong(snapshot, {
          entries: citations.map((citation) =>
            citationEntry(snapshot, citation)
          ),
          exactOf: ({ all }) => all,
          isOpposed: (a, b) => isApart(a, b) || citationsConflict(a, b),
          judge: (a, b) => {
            const isSame = isSameCitation(a, b);
            return { certain: isSame, reason: isSame ? "same" : "less" };
          },
          keysOf: ({ page }) => (page ? [page] : []),
          kind: "citation",
        })
  );

/** Every find among places, sources, archives and citations. */
export const findDuplicates = (snapshot: TreeSnapshot): Duplicates => {
  const isApart = apartIn(snapshot);
  const places = findPlaces(snapshot, isApart);
  return {
    finds: [
      ...places.finds,
      ...findSources(snapshot, isApart),
      ...findRepositories(snapshot, isApart),
      ...findCitations(snapshot, isApart),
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
  let found: { id: string }[] = [];
  const place = kind === "place" && snapshot.places.get(id);
  const source = kind === "source" && snapshot.sources.get(id);
  if (place) {
    const renamed = placeEntry(snapshot, { ...place, name, parentId });
    found = [...snapshot.places.values()]
      .filter((other) => plainName(other.name) === said)
      .map((other) => placeEntry(snapshot, other))
      .filter(
        (other) =>
          !placesOpposed(renamed, other) &&
          areAroundAlike(renamed.around, other.around)
      );
  } else if (source) {
    const renamed = sourceEntry(snapshot, { ...source, title: name });
    found = [...snapshot.sources.values()]
      .filter((other) => plainName(other.title) === said)
      .map((other) => sourceEntry(snapshot, other))
      .filter((other) => !sourcesConflict(renamed, other));
  }
  const isApart = apartIn(snapshot);
  // Leaves out the record itself, too.
  const mergeable = found
    .filter(
      (other) =>
        !isApart({ id }, other) &&
        canMergeRecords(snapshot, kind, [id, other.id])
    )
    .map((other) => other.id);
  return mergeable.length > MAX_CHOICES
    ? null
    : (keepFirst(snapshot, kind, mergeable)[0] ?? null);
};
