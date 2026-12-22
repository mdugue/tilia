/** Appends to the list that stands under a key. */
export const pushTo = <K, V>(map: Map<K, V[]>, key: K, value: V): void => {
  const list = map.get(key);
  if (list) {
    list.push(value);
  } else {
    map.set(key, [value]);
  }
};

/** Rows by what `keyOf` says of each; rows without a key are left out. */
export const groupBy = <T, K>(
  rows: Iterable<T>,
  keyOf: (row: T) => K | null | undefined
): Map<K, T[]> => {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key !== null && key !== undefined) {
      pushTo(map, key, row);
    }
  }
  return map;
};
