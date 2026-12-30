import { pushTo } from "@urahn/core";

/** `list` by what `keyOf` says of each, in the order met. */
export const groupBy = <T, K>(
  list: Iterable<T>,
  keyOf: (item: T) => K
): Map<K, T[]> => {
  const groups = new Map<K, T[]>();
  for (const item of list) {
    pushTo(groups, keyOf(item), item);
  }
  return groups;
};
