import { describe, expect, test } from "bun:test";

import { addFamily, addPerson, META_KEYS } from "@urahn/core";

import { seededStore } from "../../../components/editors/__tests__/fixture";
import { kinGroupsOf } from "../kin-group";

describe("kin groups", () => {
  test("descent, marriage and standing alone, seen from the home person", async () => {
    const { store, ids } = await seededStore();
    const extra = await store.write((tx) => {
      tx.setMeta(META_KEYS.homePersonId, ids.anna);
      const husband = addPerson(tx, { name: { given: "Otto" } });
      addFamily(tx, { partner1Id: husband, partner2Id: ids.anna });
      const godfather = addPerson(tx, { name: { given: "Karl" } });
      return { godfather, husband };
    });
    const groups = kinGroupsOf(await store.snapshot());
    expect(groups.get(ids.anna)).toBe("blood");
    expect(groups.get(ids.father)).toBe("blood");
    // Karl and Fritz share Johann as an ancestor with Anna.
    expect(groups.get(ids.karl)).toBe("blood");
    expect(groups.get(ids.half)).toBe("blood");
    expect(groups.get(ids.secondWife)).toBe("inLaw");
    expect(groups.get(extra.husband)).toBe("inLaw");
    expect(groups.get(extra.godfather)).toBe("outside");
  });

  test("without a home person only those without any family stand out", async () => {
    const { store, ids } = await seededStore();
    const alone = await store.write((tx) =>
      addPerson(tx, { name: { given: "Karl" } })
    );
    const groups = kinGroupsOf(await store.snapshot());
    expect(groups.get(alone)).toBe("outside");
    expect(groups.has(ids.anna)).toBe(false);
  });
});
