/** `list` by what `keyOf` says of each, in the order met. */
export const groupBy = <T, K>(
  list: Iterable<T>,
  keyOf: (item: T) => K
): Map<K, T[]> => {
  const groups = new Map<K, T[]>();
  for (const item of list) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
};
