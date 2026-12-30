import { describe, expect, test } from "bun:test";

import {
  addEvent,
  addPerson,
  deletePerson,
  mediaItems,
  openTreeStore,
  parseDate,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { describeChange, primaryChange } from "../change-labels";

/** Stands in for i18n: the last segment of the key, parts in German order. */
const translate = (key: string, values?: Record<string, string>): string => {
  if (key === "changes:line") {
    return `${values?.kind} ${values?.operation}: ${values?.subject}`;
  }
  if (key === "changes:lineBare") {
    return `${values?.kind} ${values?.operation}`;
  }
  return key.split(".").at(-1) ?? key;
};

describe("describeChange", () => {
  test("names an action after its most telling change", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const personId = await store.write((tx) =>
      addPerson(tx, { name: { given: "Otto", surname: "Müller" } })
    );
    await store.write((tx) => {
      addEvent(tx, {
        date: parseDate("1850"),
        principalId: personId,
        type: "birth",
      });
    });
    const snapshot = await store.snapshot();
    const [event, person] = await store.history();
    if (!event || !person) {
      throw new Error("expected two history entries");
    }
    expect(primaryChange(person)?.tableName).toBe("persons");
    expect(describeChange(person, snapshot, translate)).toBe(
      "persons insert: Otto Müller"
    );
    expect(describeChange(event, snapshot, translate)).toBe(
      "events insert: birth · Otto Müller"
    );
  });

  test("still names a person after they were deleted", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const personId = await store.write((tx) =>
      addPerson(tx, { name: { given: "Anna", surname: "Schmidt" } })
    );
    await store.write((tx) => {
      deletePerson(tx, personId);
    });
    const [deleted] = await store.history();
    if (!deleted) {
      throw new Error("expected a history entry");
    }
    expect(describeChange(deleted, await store.snapshot(), translate)).toBe(
      "persons delete: Anna Schmidt"
    );
  });

  test("names a medium without a title by its file", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) =>
      tx.insert(mediaItems, {
        fileExtension: "jpg",
        byteSize: 1,
        mimeType: "image/jpeg",
        originalName: "Fotos/Hochzeit 1921.jpg",
        sha256: "0".repeat(64),
      })
    );
    const [added] = await store.history();
    if (!added) {
      throw new Error("expected a history entry");
    }
    expect(describeChange(added, await store.snapshot(), translate)).toBe(
      "media_items insert: Hochzeit 1921.jpg"
    );
  });
});
