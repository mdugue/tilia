/** The set with the values in it, or without them. */
export const withValues = (
  set: ReadonlySet<string>,
  values: readonly string[],
  on: boolean
): Set<string> => {
  const next = new Set(set);
  for (const value of values) {
    if (on) {
      next.add(value);
    } else {
      next.delete(value);
    }
  }
  return next;
};
