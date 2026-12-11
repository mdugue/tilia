import { describe, expect, test } from "bun:test";

import { createLargeDemoTree } from "../../demo";
import { exportGedcom } from "../../gedcom";
import { birthOf, primaryName } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge } from "../plan";

const UID_LINE = /^1 UID .*\n/gmu;
const NOW = 1_700_000_000_000;

/** Name and birth: one person each in the generated family. */
const signature = (snapshot: TreeSnapshot, personId: string): string => {
  const name = primaryName(snapshot, personId);
  return `${name?.given}|${name?.surname}|${birthOf(snapshot, personId)?.dateValue}`;
};

describe("merging at the scale of a large family", () => {
  test("pairs a generated family with its own export, with and without identities", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter(), {
      name: "Groß",
    });
    await createLargeDemoTree(store, { persons: 600 });
    const here = await store.snapshot();
    const { text } = exportGedcom(here, { version: "7.0" });

    const back = await readIncoming(null, new TextEncoder().encode(text), {
      now: NOW,
    });
    const pairs = pairPersons(here, back.snapshot);
    expect(pairs).toHaveLength(here.persons.size);
    const plan = planMerge(here, back, { fileSource: null, pairs });
    expect(Object.values(plan.rows).flat()).toEqual([]);
    expect(plan.personPatches.size).toBe(0);

    // Someone else's copy of the same research: no identities at all.
    const stranger = await readIncoming(
      null,
      new TextEncoder().encode(text.replaceAll(UID_LINE, "")),
      { now: NOW }
    );
    const found = pairPersons(here, stranger.snapshot);
    expect(found.length).toBeGreaterThan(here.persons.size * 0.9);
    const wrong = found.filter(
      (pair) =>
        signature(here, pair.hereId) !==
        signature(stranger.snapshot, pair.incomingId)
    );
    expect(wrong).toEqual([]);
  });
});
