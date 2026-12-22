import type { TreeSnapshot } from "../snapshot/types";
import { META_KEYS } from "../store/store";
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

/** The pairs called different, as `pairKey`. */
export const keptApart = (
  snapshot: Pick<TreeSnapshot, "meta">
): ReadonlySet<string> =>
  new Set(parsePairs(snapshot.meta.get(META_KEYS.keptApart)));

/** The two records of every pair called different. */
export const keptApartPairs = (
  snapshot: Pick<TreeSnapshot, "meta">
): [string, string][] =>
  [...keptApart(snapshot)].flatMap((key): [string, string][] => {
    const [first, second] = key.split(SEPARATOR);
    return first && second ? [[first, second]] : [];
  });

const store = (tx: Tx, pairs: ReadonlySet<string>): void => {
  tx.setMeta(META_KEYS.keptApart, JSON.stringify([...pairs]));
};

/** Calls the records different from each other, or takes that back. */
export const setKeptApart = (
  tx: Tx,
  snapshot: Pick<TreeSnapshot, "meta">,
  ids: readonly string[],
  apart: boolean
): void => {
  const pairs = new Set(keptApart(snapshot));
  for (const key of pairsAmong(ids)) {
    if (apart) {
      pairs.add(key);
    } else {
      pairs.delete(key);
    }
  }
  store(tx, pairs);
};

/**
 * What was said about a record holds for the one it became part of. The old
 * pairs stay: undoing the merge brings the record back, but not the pairs.
 */
export const carryKeptApart = (
  tx: Tx,
  snapshot: Pick<TreeSnapshot, "meta">,
  mergedInto: ReadonlyMap<string, string>
): void => {
  const pairs = new Set(keptApart(snapshot));
  const before = pairs.size;
  for (const [first, second] of keptApartPairs(snapshot)) {
    const a = mergedInto.get(first) ?? first;
    const b = mergedInto.get(second) ?? second;
    if (a !== b) {
      pairs.add(pairKey(a, b));
    }
  }
  if (pairs.size > before) {
    store(tx, pairs);
  }
};
