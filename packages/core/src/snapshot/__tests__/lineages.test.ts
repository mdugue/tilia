import { expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { addChild, addEvent, addFamily, addPerson } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { lineagesOf } from "../lineages";

test("lines are listed oldest founder first, with everyone who descends", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const johann = addPerson(tx, { lineage: "Hamburg", name: { given: "J" } });
    const karl = addPerson(tx, { lineage: " Altona ", name: { given: "K" } });
    const late = addPerson(tx, { lineage: "Bremen", name: { given: "L" } });
    const blank = addPerson(tx, { lineage: "  ", name: { given: "B" } });
    const anna = addPerson(tx, { name: { given: "A" } });
    const grandchild = addPerson(tx, { name: { given: "G" } });
    addEvent(tx, {
      date: parseDate("1802"),
      principalId: johann,
      type: "birth",
    });
    addEvent(tx, { date: parseDate("1830"), principalId: karl, type: "birth" });
    const first = addFamily(tx, { partner1Id: johann });
    addChild(tx, first, karl);
    addChild(tx, first, anna);
    // A cousin marriage: the grandchild descends twice and counts once.
    const second = addFamily(tx, { partner1Id: karl, partner2Id: anna });
    addChild(tx, second, grandchild);
    return { blank, johann, karl, late };
  });
  const lines = lineagesOf(await store.snapshot());
  expect(lines).toEqual([
    { descendants: 3, founderId: ids.johann, name: "Hamburg" },
    { descendants: 1, founderId: ids.karl, name: "Altona" },
    { descendants: 0, founderId: ids.late, name: "Bremen" },
  ]);
});
