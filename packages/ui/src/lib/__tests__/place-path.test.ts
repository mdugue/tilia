import { expect, test } from "bun:test";

import { addPlace, loadSnapshot, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { shortPlaceLabel } from "../place-path";

test("a church is named after its village first, a town by itself", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { church, village } = await store.write((tx) => {
    const town = addPlace(tx, { name: "Hirschbronn", type: "village" });
    const building = addPlace(tx, {
      name: "Pfarrkirche St. Georg",
      parentId: town,
      type: "building",
    });
    return { church: building, village: town };
  });
  const snapshot = await loadSnapshot(store.db);
  expect(shortPlaceLabel(snapshot, church)).toBe(
    "Hirschbronn, Pfarrkirche St. Georg"
  );
  expect(shortPlaceLabel(snapshot, village)).toBe("Hirschbronn");
  expect(shortPlaceLabel(snapshot, null)).toBe("");
});
