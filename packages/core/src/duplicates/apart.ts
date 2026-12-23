import type { TreeSnapshot } from "../snapshot/types";
import { META_KEYS } from "../store/meta-keys";
import type { Tx } from "../store/tx";

/*
 * Records the user looked at and called different, kept in the project: the
 * answer belongs to the tree and goes along with its file, so nobody is
 * asked the same question twice. They are kept in pairs, since a group of
 * alike records can grow by one that nobody has judged yet.
 */

const SEPARATOR = "|";

/** One pair of records, whichever of them is named first. */
export const pairKey = (first: string, second: string): string =>
  first < second
    ? `${first}${SEPARATOR}${second}`
    : `${second}${SEPARATOR}${first}`;

const pairsAmong = (ids: readonly string[]): string[] =>
  ids.flatMap((first, index) =>
    ids.slice(index + 1).map((second) => pairKey(first, second))
  );

const parsePairs = (stored: string | undefined): string[] => {
  if (!stored) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value)
      ? value.filter((entry) => typeof entry === "string")
      : [];
  } catch {
    return [];
  }
};

const isThere = (snapshot: TreeSnapshot, id: string): boolean =>
  snapshot.persons.has(id) ||
  snapshot.places.has(id) ||
  snapshot.sources.has(id) ||
  snapshot.repositories.has(id) ||
  snapshot.citations.has(id);

/** The checks ask for every pair they compare. */
const known = new WeakMap<TreeSnapshot, ReadonlySet<string>>();

/** The pairs called different, as `pairKey`. */
export const keptApart = (snapshot: TreeSnapshot): ReadonlySet<string> => {
  const before = known.get(snapshot);
  if (before) {
    return before;
  }
  const pairs = new Set(
    parsePairs(snapshot.meta.get(META_KEYS.keptApart)).flatMap((entry) => {
      const [first, second, ...gone] = entry.split(SEPARATOR);
      return first && second && !gone.some((id) => isThere(snapshot, id))
        ? [pairKey(first, second)]
        : [];
    })
  );
  known.set(snapshot, pairs);
  return pairs;
};

/** The two records of every pair called different. */
export const keptApartPairs = (snapshot: TreeSnapshot): [string, string][] =>
  [...keptApart(snapshot)].flatMap((key): [string, string][] => {
    const [first, second] = key.split(SEPARATOR);
    return first && second ? [[first, second]] : [];
  });

const store = (tx: Tx, entries: ReadonlySet<string>): void => {
  tx.setMeta(META_KEYS.keptApart, JSON.stringify([...entries]));
};

/** Calls the records different from each other, or takes that back. */
export const setKeptApart = (
  tx: Tx,
  snapshot: TreeSnapshot,
  ids: readonly string[],
  apart: boolean
): void => {
  const pairs = pairsAmong(ids);
  const said = new Set(pairs);
  const others = parsePairs(snapshot.meta.get(META_KEYS.keptApart)).filter(
    (entry) => !said.has(entry.split(SEPARATOR).slice(0, 2).join(SEPARATOR))
  );
  store(tx, new Set([...others, ...(apart ? pairs : [])]));
};

/**
 * What was said about a record holds for the one it became part of, for as
 * long as it is part of it: the pair also names the record that is gone, so
 * that undoing the merge, which brings it back, ends what was only carried.
 */
export const carryKeptApart = (
  tx: Tx,
  snapshot: TreeSnapshot,
  mergedInto: ReadonlyMap<string, string>
): void => {
  const carried = keptApartPairs(snapshot).flatMap((pair) => {
    const gone = pair.filter((id) => mergedInto.has(id));
    const [a = "", b = ""] = pair.map((id) => mergedInto.get(id) ?? id);
    return gone.length > 0 && a !== b
      ? [[pairKey(a, b), ...gone].join(SEPARATOR)]
      : [];
  });
  if (carried.length > 0) {
    store(
      tx,
      new Set([
        ...parsePairs(snapshot.meta.get(META_KEYS.keptApart)),
        ...carried,
      ])
    );
  }
};
