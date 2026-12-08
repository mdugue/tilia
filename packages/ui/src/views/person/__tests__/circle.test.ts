import { describe, expect, test } from "bun:test";

import {
  addAssociation,
  addEvent,
  addParticipant,
  addPerson,
} from "@urahn/core";

import {
  date,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import { circleGroups, personCircle } from "../circle";

/** Anna's baptism with a godfather, a name-only godmother and her father. */
const withBaptism = async () => {
  const { store, ids } = await seededStore();
  const extra = await store.write((tx) => {
    const vogt = addPerson(tx, { name: { given: "Karl", surname: "Vogt" } });
    const baptism = addEvent(tx, {
      date: date("3.2.1726"),
      participants: [
        { personId: vogt, role: "godparent" },
        { personId: null, personPhrase: "Barbara Kögel", role: "godparent" },
        { personId: ids.father, role: "witness" },
      ],
      principalId: ids.anna,
      type: "baptism",
    });
    return { baptism, vogt };
  });
  return { extra, ids, store };
};

describe("person circle", () => {
  test("names who stood at the person's events, outside the family", async () => {
    const { store, ids, extra } = await withBaptism();
    const circle = personCircle(await store.snapshot(), ids.anna);
    expect(circle.persons.map((entry) => entry.personId)).toEqual([extra.vogt]);
    expect(circle.persons[0]?.first).toMatchObject({
      role: "godparent",
      side: "theirs",
    });
    expect(circle.names).toHaveLength(1);
    expect(circle.names[0]?.phrase).toBe("Barbara Kögel");
  });

  test("seen from the godparent, the person is in their circle", async () => {
    const { store, ids, extra } = await withBaptism();
    const circle = personCircle(await store.snapshot(), extra.vogt);
    expect(circle.persons).toHaveLength(1);
    expect(circle.persons[0]).toMatchObject({
      first: { role: "godparent", side: "ours" },
      personId: ids.anna,
    });
  });

  test("a family event counts for both partners", async () => {
    const { store, ids } = await seededStore();
    const witness = await store.write((tx) => {
      const id = addPerson(tx, { name: { given: "Paul" } });
      addParticipant(tx, ids.marriage, { personId: id, role: "witness" });
      return id;
    });
    const snapshot = await store.snapshot();
    for (const partner of [ids.father, ids.mother]) {
      expect(
        personCircle(snapshot, partner).persons.map((entry) => entry.personId)
      ).toEqual([witness]);
    }
    const seen = personCircle(snapshot, witness).persons.map(
      (entry) => entry.personId
    );
    expect(seen.toSorted()).toEqual([ids.father, ids.mother].toSorted());
  });

  test("the same name twice is one name, counted twice", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      for (const [child, written] of [
        [ids.anna, "Barbara Kögel"],
        [ids.karl, "barbara  kögel"],
      ] as const) {
        addEvent(tx, {
          participants: [
            { personId: null, personPhrase: written, role: "godparent" },
          ],
          principalId: child,
          type: "baptism",
        });
      }
    });
    const snapshot = await store.snapshot();
    expect(personCircle(snapshot, ids.anna).names[0]?.occasions).toHaveLength(
      1
    );
    // Both baptisms belong to the father only through his children.
    expect(personCircle(snapshot, ids.father).names).toEqual([]);
  });

  test("a tie entered by hand is not repeated", async () => {
    const { store, ids, extra } = await withBaptism();
    await store.write((tx) => {
      addAssociation(tx, ids.anna, { associateId: extra.vogt });
    });
    const circle = personCircle(await store.snapshot(), ids.anna);
    expect(circle.persons).toEqual([]);
  });

  test("groups the circle by role: godparents together, wedding witnesses apart", async () => {
    const { store, ids, extra } = await withBaptism();
    const paul = await store.write((tx) => {
      const id = addPerson(tx, { name: { given: "Paul" } });
      addParticipant(tx, ids.marriage, { personId: id, role: "witness" });
      return id;
    });
    const snapshot = await store.snapshot();
    const anna = circleGroups(snapshot, ids.anna);
    expect(anna.map((group) => [group.role, group.side])).toEqual([
      ["godparent", "theirs"],
    ]);
    expect(anna[0]?.members.map((member) => member.kind)).toEqual([
      "person",
      "name",
    ]);
    const father = circleGroups(snapshot, ids.father);
    expect(
      father.some((group) => group.role === "witness" && group.wedding)
    ).toBe(true);
    expect(
      father.find((group) => group.wedding)?.members.map((member) => member.key)
    ).toEqual([`person:${paul}`]);
    // Seen from the godfather, Anna is a godchild: the group is ours.
    expect(circleGroups(snapshot, extra.vogt)[0]).toMatchObject({
      role: "godparent",
      side: "ours",
    });
  });
});
