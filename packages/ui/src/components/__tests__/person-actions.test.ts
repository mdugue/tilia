import { describe, expect, test } from "bun:test";

import { addEvent, addPerson, openTreeStore, parseDate } from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

import { initI18n } from "../../i18n";
import { personLines } from "../person-actions";

describe("personLines", () => {
  test("gives one line per person with the life dates", async () => {
    await initI18n("de");
    const store = await openTreeStore(createBunSqliteTestAdapter(), {
      name: "Test",
    });
    const ids = await store.write((tx) => {
      const anna = addPerson(tx, { name: { given: "Anna", surname: "Meier" } });
      addEvent(tx, {
        date: parseDate("12.3.1743"),
        principalId: anna,
        type: "birth",
      });
      addEvent(tx, {
        date: parseDate("1801"),
        principalId: anna,
        type: "death",
      });
      return [anna, addPerson(tx, { name: { given: "Karl" } })];
    });
    expect(personLines(await store.snapshot(), ids, "de")).toBe(
      "Anna Meier (* 12.03.1743, † 1801)\nKarl"
    );
  });
});
