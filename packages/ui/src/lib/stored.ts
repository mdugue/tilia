/*
 * Reading back what the app keeps in the browser's storage: whatever is
 * there may be from another version, written by hand or cut off, so it is
 * read as unknown and checked field by field.
 */

/** A plain object (not an array, not null). */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The object stored as JSON in `raw`; an empty one for anything else. */
export const storedRecord = (
  raw: string | null | undefined
): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
};
