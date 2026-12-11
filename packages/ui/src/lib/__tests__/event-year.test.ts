import { expect, test } from "bun:test";

import { addEvent, addPerson, parseDate } from "@urahn/core";

import { seededStore } from "../../components/editors/__tests__/fixture";
import { filterYearOfEvent, lifespanOf, yearOfEvent } from "../event-year";

const lifeOf = async (born: string, died: string) => {
  const { store } = await seededStore();
  const personId = await store.write((tx) => {
    const id = addPerson(tx, { name: { given: "Ahn" } });
    addEvent(tx, { date: parseDate(born), principalId: id, type: "birth" });
    addEvent(tx, { date: parseDate(died), principalId: id, type: "death" });
    return id;
  });
  return { personId, snapshot: await store.snapshot() };
};

test("a lifespan shows no year that the dates do not name", async () => {
  const { personId, snapshot } = await lifeOf(
    "zwischen 1800 und 1899",
    "zwischen 1900 und 1999"
  );
  expect(lifespanOf(snapshot, personId, "de")).toBe("19. Jh.–20. Jh.");
  expect(lifespanOf(snapshot, personId, "en")).toBe("19th c.–20th c.");
  const birth = [...snapshot.events.values()].find(
    (event) => event.dateValue === "BET 1800 AND 1899"
  );
  expect(yearOfEvent(birth)).toBeNull();
  // The year filter of a register still finds them in their century.
  expect(filterYearOfEvent(birth)).toBe(1849);
});

test("a life within one century names it once, exact years stay", async () => {
  const within = await lifeOf(
    "zwischen 1700 und 1799",
    "zwischen 1700 und 1799"
  );
  expect(lifespanOf(within.snapshot, within.personId, "de")).toBe("18. Jh.");
  const exact = await lifeOf("1743", "1810");
  expect(lifespanOf(exact.snapshot, exact.personId, "de")).toBe("1743–1810");
});
