import { describe, expect, test } from "bun:test";

import { DOCUMENT_SQL, SEARCH_KINDS } from "../search";
import { REINDEX_RULES } from "../tx";

const READ_TABLE = /\b(?:FROM|JOIN) (?<table>[a-z_]+)\b(?!\()/gu;

const tablesRead = (sql: string): string[] => [
  ...new Set(
    [...sql.matchAll(READ_TABLE)].map(({ groups }) => groups?.table ?? "")
  ),
];

describe("the search index", () => {
  test.each([...SEARCH_KINDS])(
    "a write to any table a %s is found by refreshes it",
    (kind) => {
      const tables = tablesRead(DOCUMENT_SQL[kind]);
      expect(tables).not.toEqual([]);
      const forgotten = tables.filter(
        (table) => !REINDEX_RULES[table]?.some((rule) => rule.kind === kind)
      );
      expect(forgotten).toEqual([]);
    }
  );
});
