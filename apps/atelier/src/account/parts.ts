import type { SqlStatement } from "@urahn/core";

/** Letters of SQL and values in one request, before they are packed. */
export const REQUEST_LENGTH = 5_000_000;

/**
 * Much goes over in parts: a function on Vercel takes 4.5 MB (packed) at a
 * time, and reading in a family of 3,000 persons is one change of 5.5 MB.
 */
export const partsToSend = (
  statements: readonly SqlStatement[],
  limit = REQUEST_LENGTH
): SqlStatement[][] => {
  const parts: SqlStatement[][] = [[]];
  let length = 0;
  for (const statement of statements) {
    const size =
      statement.sql.length +
      (statement.params ?? []).reduce<number>(
        (sum, value) => sum + String(value).length,
        0
      );
    if (length > 0 && length + size > limit) {
      parts.push([]);
      length = 0;
    }
    parts.at(-1)?.push(statement);
    length += size;
  }
  return parts;
};
