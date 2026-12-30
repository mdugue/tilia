import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  events,
  families,
} from "@urahn/core";

import {
  date,
  fact,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import { buildFamilyStory } from "../story";

describe("family story", () => {
  test("tells a marriage from the wedding to the first death", async () => {
    const { store, ids } = await seededStore();
    const story = buildFamilyStory(await store.snapshot(), ids.family);
    expect(story.partnerIds).toEqual([ids.father, ids.mother]);
    expect(story.marriage?.id).toBe(ids.marriage);
    expect(story.years).toBe(15);
    expect(story.end).toEqual({ personId: ids.mother, reason: "death" });
    // Maria is only known to be born in 1702: "about 22" at the wedding.
    expect(story.agesAtMarriage).toEqual([25, 22]);
    expect(story.childIds).toEqual([ids.anna, ids.karl]);
    expect(story.diedYoung).toBe(0);
    expect(story.childSpan).toBe(4);
    expect(story.rows.map((row) => [row.kind, row.yearsIn])).toEqual([
      ["event", 0],
      ["child_birth", 1],
      ["child_birth", 5],
      ["partner_death", 15],
      ["partner_death", 35],
    ]);
  });

  test("leaves out what is not known", async () => {
    const { store, ids } = await seededStore();
    const story = buildFamilyStory(await store.snapshot(), ids.secondFamily);
    expect(story.marriage).toBeUndefined();
    expect(story.years).toBeNull();
    expect(story.agesAtMarriage).toEqual([null, null]);
    expect(story.childIds).toEqual([ids.half]);
    expect(story.childSpan).toBeNull();
  });
  test("a step-child who grew up in the union was not born to it", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addChild(tx, ids.secondFamily, ids.anna, {
        relationToPartner1: "biological",
        relationToPartner2: "step",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.secondFamily);
    expect(
      story.rows.some(
        (row) => row.kind === "child_birth" && row.key.includes(ids.anna)
      )
    ).toBe(false);
  });

  test("years as a couple count from before the wedding", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1720"),
        familyId: ids.family,
        type: "partnership",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.family);
    expect(story.wedding?.id).toBe(ids.marriage);
    expect(story.partnership?.dateValue).toBe("1720");
    // Married for 15 years, a couple for five more.
    expect(story.years).toBe(15);
    expect(story.rows.map((row) => row.yearsIn)).toEqual([0, 5, 6, 10, 20, 40]);
  });

  test("years as a couple are not years married", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1741"),
        familyId: ids.secondFamily,
        type: "partnership",
      });
      addEvent(tx, { familyId: ids.secondFamily, type: "marriage" });
      addEvent(tx, {
        date: date("1750"),
        familyId: ids.secondFamily,
        type: "divorce",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.secondFamily);
    expect(story.bond).toBe("married");
    expect(story.wedding).toBeDefined();
    expect(story.years).toBeNull();
  });

  test("a couple not married begins and ends with their partnership", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      tx.update(families, ids.secondFamily, { type: "unmarried" });
      addEvent(tx, {
        date: date("1741"),
        familyId: ids.secondFamily,
        type: "partnership",
      });
      addEvent(tx, {
        date: date("1750"),
        familyId: ids.secondFamily,
        type: "separation",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.secondFamily);
    expect(story.partnership?.dateValue).toBe("1741");
    expect(story.wedding).toBeUndefined();
    expect(story.ending?.type).toBe("separation");
    expect(story.bond).toBe("together");
    expect(story.end).toEqual({ reason: "separation" });
    expect(story.years).toBe(9);
  });

  test("an annulment ends a marriage before a partner's death", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        date: date("1730"),
        familyId: ids.family,
        type: "annulment",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.family);
    expect(story.bond).toBe("married");
    expect(story.end).toEqual({ reason: "annulment" });
    expect(story.years).toBe(5);
  });

  test("a dated end stands before one without a date", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, { familyId: ids.family, type: "divorce" });
      addEvent(tx, {
        date: date("1735"),
        familyId: ids.family,
        type: "separation",
      });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.family);
    expect(story.ending?.type).toBe("separation");
    expect(story.end).toEqual({ reason: "separation" });
    expect(story.years).toBe(10);
  });

  test("a death without a year leaves open who died first", async () => {
    const { store, ids } = await seededStore();
    const { widower, family } = await store.write((tx) => {
      const personId = addPerson(tx, { name: { given: "Otto" }, sex: "M" });
      fact(tx, personId, "death");
      const familyId = addFamily(tx, {
        partner1Id: personId,
        partner2Id: ids.mother,
        type: "marriage",
      });
      addEvent(tx, { date: date("1720"), familyId, type: "marriage" });
      return { family: familyId, widower: personId };
    });
    const story = buildFamilyStory(await store.snapshot(), family);
    // Maria died in 1740, but he may have died long before her.
    expect(story.end).toBeNull();
    expect(story.years).toBeNull();
    const deathsIn = (rows: typeof story.rows) =>
      rows.flatMap((row) =>
        row.kind === "partner_death" ? [row.personId] : []
      );
    expect(deathsIn(story.rows)).toEqual([ids.mother]);
    expect(deathsIn(story.undated)).toEqual([widower]);

    await store.write((tx) => {
      addEvent(tx, {
        date: date("1730"),
        familyId: family,
        type: "divorce",
      });
    });
    const divorced = buildFamilyStory(await store.snapshot(), family);
    expect(divorced.end).toEqual({ reason: "divorce" });
    expect(divorced.years).toBe(10);
  });

  test("a divorce without a year is no marriage until death", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, { familyId: ids.family, type: "divorce" });
    });
    const story = buildFamilyStory(await store.snapshot(), ids.family);
    expect(story.end).toBeNull();
    expect(story.years).toBeNull();
    expect(story.rows.some((row) => row.event.type === "divorce")).toBe(false);
    expect(story.undated.map((row) => row.event.type)).toEqual(["divorce"]);
  });

  test("a death that did not happen ends nothing", async () => {
    const { store, ids } = await seededStore();
    const child = await store.write((tx) => {
      const personId = addPerson(tx, { name: { given: "Emil" }, sex: "M" });
      fact(tx, personId, "birth", "1744");
      const death = fact(tx, personId, "death", "1750");
      tx.update(events, death, { isNegated: true });
      addChild(tx, ids.secondFamily, personId);
      return personId;
    });
    const story = buildFamilyStory(await store.snapshot(), ids.secondFamily);
    expect(story.childIds).toContain(child);
    expect(story.diedYoung).toBe(0);
    expect(story.rows.some((row) => row.kind === "child_death")).toBe(false);
  });
});
