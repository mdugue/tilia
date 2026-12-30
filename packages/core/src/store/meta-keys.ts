/** What `tree_meta` holds about a project as a whole. */
export const META_KEYS = {
  createdAt: "created_at",
  gedcomHeader: "gedcom_header",
  homePersonId: "home_person_id",
  keptApart: "kept_apart",
  name: "name",
  treeId: "tree_id",
} as const;

/** A list kept as JSON in `tree_meta`; what cannot be read is no entry. */
export const parseStoredList = <T>(
  stored: string | undefined,
  isEntry: (value: unknown) => value is T
): T[] => {
  if (!stored) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
};
