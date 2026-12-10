import { describe, expect, test } from "bun:test";

import { addEvent, addPerson } from "@urahn/core";

import {
  date,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import { circleOverlay } from "../../graph/view/circle";
import { circleLayout } from "../layout";

/** Anna's baptism with a godfather and a name-only godmother. */
const withBaptism = async () => {
  const { store, ids } = await seededStore();
  const vogt = await store.write((tx) => {
    const id = addPerson(tx, { name: { given: "Karl", surname: "Vogt" } });
    addEvent(tx, {
      date: date("3.2.1726"),
      participants: [
        { personId: id, role: "godparent" },
        { personId: null, personPhrase: "Barbara Kögel", role: "godparent" },
      ],
      principalId: ids.anna,
      type: "baptism",
    });
    return id;
  });
  return { ids, snapshot: await store.snapshot(), vogt };
};

describe("circle layout", () => {
  test("family inside, the known next, names outside", async () => {
    const { ids, snapshot, vogt } = await withBaptism();
    const layout = circleLayout(snapshot, ids.anna);
    const orbitOf = (key: string) =>
      layout.members.find((member) => member.key === key)?.orbit;
    expect(orbitOf(ids.father)).toBe("family");
    expect(orbitOf(ids.karl)).toBe("family");
    expect(orbitOf(vogt)).toBe("known");
    expect(orbitOf("name:Barbara Kögel")).toBe("names");
    const { family, known, names } = layout.radii;
    expect(family && known && names).toBeTruthy();
    expect(family?.rx ?? 0).toBeLessThan(known?.rx ?? 0);
    expect(known?.rx ?? 0).toBeLessThan(names?.rx ?? 0);
  });

  test("every card stays inside the drawing", async () => {
    const { ids, snapshot } = await withBaptism();
    const { members, reach } = circleLayout(snapshot, ids.anna);
    for (const member of members) {
      expect(Math.abs(member.x)).toBeLessThan(reach.x);
      expect(Math.abs(member.y)).toBeLessThan(reach.y);
    }
  });

  test("a person alone still has a drawing with an empty Umfeld", async () => {
    const { store } = await seededStore();
    const lone = await store.write((tx) =>
      addPerson(tx, { name: { given: "Ida" } })
    );
    const layout = circleLayout(await store.snapshot(), lone);
    expect(layout.members).toEqual([]);
    expect(layout.radii.known).toBeDefined();
    expect(layout.reach.x).toBeGreaterThan(layout.radii.known?.rx ?? 0);
  });
});

describe("circle threads", () => {
  test("a thread joins two shown persons once", async () => {
    const { ids, snapshot, vogt } = await withBaptism();
    const { threads } = circleOverlay(snapshot, [ids.anna, vogt, ids.father]);
    expect(threads).toHaveLength(1);
    expect(threads[0]).toMatchObject({ fromId: vogt, toId: ids.anna });
    expect(circleOverlay(snapshot, [ids.anna, ids.father]).threads).toEqual([]);
  });

  test("the bottom of each orbit stays free for its name", async () => {
    const { ids, snapshot } = await withBaptism();
    const layout = circleLayout(snapshot, ids.anna);
    for (const member of layout.members) {
      const below = member.y > 0;
      // A card standing at the bottom would cover the orbit's name.
      expect(below && Math.abs(member.x) < 100).toBe(false);
    }
  });
});
