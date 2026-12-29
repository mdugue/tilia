import { describe, expect, test } from "bun:test";

import { addChild, addEvent, addFamily, addPerson, events } from "@urahn/core";

import {
  date,
  fact,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import { siblingGroupsOf, parentFamiliesOf, unionsOf } from "../relatives";
import { summarize } from "../summary";
import { ageStyleOf, buildTimeline } from "../timeline";
import type { TimelineRow } from "../timeline";

const summary = (row: TimelineRow): string =>
  row.kind === "derived"
    ? `${row.relation}@${row.age?.years ?? "-"}`
    : `${row.event.type}@${row.age?.years ?? "-"}`;

describe("life timeline", () => {
  test("merges own, family and relatives' events in order", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const timeline = buildTimeline(snapshot, ids.father);
    expect(timeline.dated.map(summary)).toEqual([
      "birth@-",
      "marriage@25",
      "child_birth@25",
      "child_birth@30",
      "partner_death@40",
      "child_birth@43",
      "death@60",
    ]);
    expect(timeline.undated).toEqual([]);
    const marriage = timeline.dated.find(
      (row) => row.kind === "event" && row.event.type === "marriage"
    );
    expect(marriage?.kind === "event" && marriage.partnerId).toBe(ids.mother);
    expect(marriage?.kind === "event" && marriage.familyId).toBe(ids.family);
  });

  test("the birth of a child names the other parent", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const others = buildTimeline(snapshot, ids.father).dated.flatMap((row) =>
      row.kind === "derived" && row.relation === "child_birth"
        ? [row.otherParentId]
        : []
    );
    expect(others).toEqual([ids.mother, ids.mother, ids.secondWife]);
  });

  test("a death that did not happen stays a fact and ends no life", async () => {
    const { store, ids } = await seededStore();
    const { childId, eventId } = await store.write((tx) => {
      const child = addPerson(tx, { name: { given: "Emil" } });
      addChild(tx, addFamily(tx, { partner1Id: ids.anna }), child);
      const death = fact(tx, ids.anna, "death", "1770");
      tx.update(events, death, { isNegated: true });
      return { childId: child, eventId: death };
    });
    const snapshot = await store.snapshot();
    expect(summarize(snapshot, ids.anna).death).toBeUndefined();
    expect(summarize(snapshot, ids.anna).ageAtDeath).toBeNull();
    const rows = buildTimeline(snapshot, ids.anna);
    expect([...rows.dated, ...rows.undated].map((row) => row.key)).toContain(
      eventId
    );
    expect(buildTimeline(snapshot, childId).dated).toEqual([]);
  });

  test("ages are approximate for imprecise dates", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const births = buildTimeline(snapshot, ids.father).dated.filter(
      (row) => row.kind === "derived" && row.relation === "child_birth"
    );
    const [anna, karl] = births;
    expect(anna?.age).toEqual({
      approximate: false,
      maxYears: 25,
      minYears: 25,
      years: 25,
    });
    expect(anna?.age && ageStyleOf(anna.age)).toBe("exact");
    expect(karl?.age?.approximate).toBe(true);
    expect(karl?.age && ageStyleOf(karl.age)).toBe("approximate");
    expect(
      ageStyleOf({ approximate: true, maxYears: 66, minYears: 41, years: 53 })
    ).toBe("range");
  });

  test("hides ages before birth and after death, keeps parents' deaths within life", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      fact(tx, ids.anna, "death", "1.1.1750");
      fact(tx, ids.anna, "burial", "5.1.1750");
      fact(tx, ids.anna, "occupation");
      fact(tx, ids.anna, "residence");
    });
    const snapshot = await store.snapshot();
    const timeline = buildTimeline(snapshot, ids.anna);
    // The father died 1760, after Anna: not part of her life.
    expect(timeline.dated.map(summary)).toEqual([
      "birth@-",
      "parent_death@14",
      "death@23",
      "burial@-",
    ]);
    expect(timeline.undated.map(summary)).toEqual([
      "occupation@-",
      "residence@-",
    ]);
  });

  test("a death some time after a year ends no life at that year", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      fact(tx, ids.anna, "death", "nach 1730");
      fact(tx, ids.anna, "residence", "1770");
    });
    const { dated } = buildTimeline(await store.snapshot(), ids.anna);
    expect(dated.map(summary)).toContain("residence@44");
    // The father died in 1760, 29 years after 1731.
    expect(dated.map((row) => row.key)).toContain(`parent_death:${ids.father}`);
  });

  test("a date that only names its century stands with the undated", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      fact(tx, ids.anna, "occupation", "zwischen 1700 und 1799");
    });
    const snapshot = await store.snapshot();
    const timeline = buildTimeline(snapshot, ids.anna);
    expect(timeline.dated.map((row) => row.event.type)).not.toContain(
      "occupation"
    );
    expect(timeline.undated.map(summary)).toEqual(["occupation@-"]);
  });

  test("places a 'before' date at its known end", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      fact(tx, ids.karl, "death", "vor 3.5.1790");
      fact(tx, ids.karl, "occupation", "1760");
    });
    const snapshot = await store.snapshot();
    const timeline = buildTimeline(snapshot, ids.karl);
    expect(timeline.dated.map((row) => row.event.type)).toEqual([
      "birth",
      "death",
      "occupation",
      "death",
      "death",
    ]);
    const last = timeline.dated.at(-1);
    expect(last?.kind).toBe("event");
    expect(last?.age && ageStyleOf(last.age)).toBe("range");
  });

  test("shows the role and the principals of attended events", async () => {
    const { store, ids } = await seededStore();
    const { baptism } = await store.write((tx) => {
      const witness = addPerson(tx, { name: { given: "Zeuge" } });
      return {
        baptism: addEvent(tx, {
          date: date("3.2.1726"),
          participants: [
            { personId: ids.karl, role: "godparent" },
            { personId: witness, role: "witness" },
            { personId: null, personPhrase: "Pfarrer Roth", role: "officiant" },
          ],
          principalId: ids.anna,
          type: "baptism",
        }),
      };
    });
    const snapshot = await store.snapshot();
    const attended = buildTimeline(snapshot, ids.karl).dated.find(
      (row) => row.event.id === baptism
    );
    expect(attended?.kind).toBe("event");
    if (attended?.kind !== "event") {
      return;
    }
    expect(attended.role).toBe("godparent");
    expect(attended.principalIds).toEqual([ids.anna]);
    // Born "about 1730": attending in 1726 is before the birth.
    expect(attended.age).toBeNull();
    expect(attended.companions.map((entry) => entry.role)).toEqual([
      "witness",
      "officiant",
    ]);

    const own = buildTimeline(snapshot, ids.anna).dated.find(
      (row) => row.event.id === baptism
    );
    expect(own?.kind === "event" && own.principalIds).toEqual([]);
    expect(own?.kind === "event" && own.companions.length).toBe(3);
    expect(own?.age?.years).toBe(0);
    expect(own?.age?.approximate).toBe(false);
  });
});

describe("relatives", () => {
  test("separates full and half-siblings", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(siblingGroupsOf(snapshot, ids.anna)).toEqual({
      full: [ids.karl],
      half: [{ personId: ids.half, sharedParentIds: [ids.father] }],
    });
    expect(siblingGroupsOf(snapshot, ids.half)).toEqual({
      full: [],
      half: [
        { personId: ids.anna, sharedParentIds: [ids.father] },
        { personId: ids.karl, sharedParentIds: [ids.father] },
      ],
    });
    expect(siblingGroupsOf(snapshot, ids.father)).toEqual({
      full: [],
      half: [],
    });
  });

  test("lists parent families with the relation per parent", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const [family] = parentFamiliesOf(snapshot, ids.anna);
    expect(family?.familyId).toBe(ids.family);
    expect(
      family?.parents.map((parent) => [
        parent.personId,
        parent.slot,
        parent.relation,
      ])
    ).toEqual([
      [ids.father, 1, "biological"],
      [ids.mother, 2, "biological"],
    ]);
  });

  test("orders unions by marriage, then first child", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const unions = unionsOf(snapshot, ids.father);
    expect(unions.map((union) => union.partnerId)).toEqual([
      ids.mother,
      ids.secondWife,
    ]);
    expect(unions[0]?.marriage?.id).toBe(ids.marriage);
    expect(unions[0]?.children.map((child) => child.childId)).toEqual([
      ids.anna,
      ids.karl,
    ]);
  });
  test("a step-child's birth and a step-parent's death are not this life's", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addChild(tx, ids.secondFamily, ids.anna, {
        relationToPartner1: "biological",
        relationToPartner2: "step",
      });
    });
    const snapshot = await store.snapshot();
    const relatives = (personId: string) =>
      buildTimeline(snapshot, personId).dated.flatMap((row) =>
        row.kind === "derived" ? [`${row.relation}:${row.relativeId}`] : []
      );
    expect(relatives(ids.secondWife)).not.toContain(`child_birth:${ids.anna}`);
    expect(relatives(ids.anna)).not.toContain(`parent_death:${ids.secondWife}`);
  });
});
