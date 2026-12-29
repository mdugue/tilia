import { describe, expect, test } from "bun:test";

import { LOCALES } from "../../locale";
import type { Locale } from "../../locale";
import { createDemoTree } from "../demo";
import { translatedDemoTexts } from "../texts";
import { createMemoryMediaStore, openTestStore } from "./support";

/* Every free text the translation covers, read back from a written demo. */
const FIELDS = [
  ["events", "value"],
  ["events", "description"],
  ["events", "cause"],
  ["events", "custom_label"],
  ["event_participants", "role_detail"],
  ["person_associations", "role_detail"],
  ["repositories", "note"],
  ["sources", "note"],
  ["research_notes", "body"],
  ["media_items", "title"],
  ["media_items", "description"],
  ["tree_meta", "value"],
] as const;

const textsOf = async (locale: Locale): Promise<Set<string>> => {
  const store = await openTestStore();
  await createDemoTree(store, { files: createMemoryMediaStore(), locale });
  const texts = new Set<string>();
  for (const [table, column] of FIELDS) {
    const { rows } = await store.adapter.query({
      sql: `SELECT DISTINCT ${column} FROM ${table} WHERE ${column} IS NOT NULL`,
    });
    for (const [value] of rows) {
      texts.add(String(value));
    }
  }
  return texts;
};

/* Words that only a German free text has; names and sources are allowed. */
const GERMAN =
  /\b(?:um \d{4}|Beispielbild|Hochzeit|Grabstein|Familie [A-Z]|Kollege|Nachbar|Freundin|Bräutigam|Brautvater|Luftangriff|Abschrift:|Karteikarte)/u;

describe("demo texts", () => {
  test("every translated German text occurs in the demo", async () => {
    const german = await textsOf("de");
    // Real portraits (not part of this test) carry this description.
    const missing = translatedDemoTexts().filter(
      (text) => !german.has(text) && text !== "Porträt, Beispielbild"
    );
    expect(missing).toEqual([]);
  }, 60_000);

  for (const locale of LOCALES.filter((code) => code !== "de")) {
    test(`no German free text is left in ${locale}`, async () => {
      const left = [...(await textsOf(locale))].filter((text) =>
        GERMAN.test(text)
      );
      expect(left).toEqual([]);
    }, 60_000);
  }
});
