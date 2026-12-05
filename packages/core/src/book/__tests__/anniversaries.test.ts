import { expect, test } from "bun:test";

import { fromCanonical } from "../../dates";
import { createDemoTree } from "../../demo";
import { openTreeStore } from "../../store";
import { createBunSqliteTestAdapter } from "../../testing";
import { anniversaries } from "../anniversaries";

test("finds the events whose day comes round, nearest first", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  // 30 October is a birthday in the demo family (Emilie Auguste, 1822).
  const found = anniversaries(snapshot, { day: 30, month: 10, year: 2022 }, 6);
  expect(found.length).toBeGreaterThan(0);
  const [first] = found;
  expect(first?.inDays).toBe(0);
  expect(first?.years).toBe(200);
  expect(first?.round).toBe(true);
  for (const [index, item] of found.entries()) {
    const date = fromCanonical(item.event.dateValue ?? "");
    expect(date.kind).toBe("point");
    expect(item.inDays).toBeGreaterThanOrEqual(found[index - 1]?.inDays ?? 0);
  }
});
