import { describe, expect, test } from "bun:test";

import { addChild } from "@urahn/core";

import { seededStore } from "../../../components/editors/__tests__/fixture";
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
});
