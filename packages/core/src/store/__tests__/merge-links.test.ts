import { expect, test } from "bun:test";

import type { CropRect } from "../../ports";
import {
  citationLinks,
  eventParticipants,
  familyChildren,
  mediaItems,
} from "../../schema";
import { createBunSqliteTestAdapter } from "../../testing";
import { ChildTies } from "../child-ties";
import {
  addAssociation,
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
  linkMedia,
} from "../commands";
import { mergePersons } from "../merge";
import { mergeFamilies } from "../merge-families";
import { openTreeStore } from "../store";
import type { Tx } from "../tx";

// What two records say about the same picture, citation, event or tie
// survives when the records become one: nothing that differs is dropped.

const FACE: CropRect = { height: 0.2, width: 0.2, x: 0.1, y: 0.1 };
const OTHER_FACE: CropRect = { height: 0.3, width: 0.3, x: 0.6, y: 0.1 };

const open = async () =>
  await openTreeStore(createBunSqliteTestAdapter(), { name: "Test" });

const addPicture = (tx: Tx): string =>
  tx.insert(mediaItems, {
    byteSize: 1,
    fileExtension: "jpg",
    mimeType: "image/jpeg",
    sha256: "a".repeat(64),
  });

const addTwins = (tx: Tx) => ({
  kept: addPerson(tx, { name: { given: "Anna" } }),
  other: addPerson(tx, { name: { given: "Anna" } }),
});

type Twins = ReturnType<typeof addTwins>;

/** Two records of one person, told by `arrange` and merged. */
const mergedTwins = async (arrange: (tx: Tx, twins: Twins) => void) => {
  const store = await open();
  const twins = await store.write((tx) => {
    const added = addTwins(tx);
    arrange(tx, added);
    return added;
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, twins.kept, twins.other, new ChildTies());
  });
  return { after: await store.snapshot(), kept: twins.kept };
};

test("a picture at both persons keeps the region and caption of either", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const picture = addPicture(tx);
    linkMedia(tx, picture, { id: kept, kind: "person" });
    linkMedia(
      tx,
      picture,
      { id: other, kind: "person" },
      { caption: "Hochzeit", cropRect: FACE }
    );
  });
  expect(after.mediaLinksByTarget.get(`person:${keptId}`)).toMatchObject([
    { caption: "Hochzeit", cropRect: FACE },
  ]);
});

test("two regions of one picture stay two", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const picture = addPicture(tx);
    for (const [id, cropRect] of [
      [kept, FACE],
      [other, OTHER_FACE],
    ] as const) {
      linkMedia(tx, picture, { id, kind: "person" }, { cropRect });
    }
  });
  expect(
    after.mediaLinksByTarget
      .get(`person:${keptId}`)
      ?.map((link) => link.cropRect)
  ).toEqual([FACE, OTHER_FACE]);
});

test("a picture at several families of a couple keeps what each says", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const partner1Id = addPerson(tx, { name: { given: "Peter" } });
    const partner2Id = addPerson(tx, { name: { given: "Maria" } });
    const picture = addPicture(tx);
    return [{}, { cropRect: FACE }, { caption: "Hochzeit" }].map((said) => {
      const id = addFamily(tx, { partner1Id, partner2Id });
      linkMedia(tx, picture, { id, kind: "family" }, said);
      return id;
    });
  });
  const [keepId = "", ...otherIds] = ids;
  const before = await store.snapshot();
  await store.write((tx) => {
    mergeFamilies(tx, before, keepId, otherIds, new ChildTies());
  });
  const after = await store.snapshot();
  expect(after.mediaLinksByTarget.get(`family:${keepId}`)).toMatchObject([
    { caption: "Hochzeit", cropRect: FACE },
  ]);
});

test("a citation at both persons keeps who knew it", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const citation = addCitation(tx, {
      sourceId: addSource(tx, { title: "Taufbuch" }),
      targets: [{ id: kept, kind: "person" }],
    });
    tx.insert(citationLinks, {
      citationId: citation,
      informant: "primary",
      targetId: other,
      targetKind: "person",
    });
  });
  expect(after.citationLinksByTarget.get(`person:${keptId}`)).toMatchObject([
    { informant: "primary" },
  ]);
});

test("a witness entered twice at one event keeps the note", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const eventId = addEvent(tx, {
      principalId: addPerson(tx, { name: { given: "Karl" } }),
      type: "baptism",
    });
    tx.insert(eventParticipants, { eventId, personId: kept, role: "witness" });
    tx.insert(eventParticipants, {
      age: "32y",
      eventId,
      note: "in Vertretung",
      personId: other,
      role: "witness",
    });
  });
  expect(after.participationsByPerson.get(keptId)).toMatchObject([
    { age: "32y", note: "in Vertretung" },
  ]);
});

test("ties of one role told differently both stay", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const friend = addPerson(tx, { name: { given: "Karl" } });
    for (const [personId, roleDetail] of [
      [kept, "Nachbar"],
      [other, "Pflegekind"],
      [other, "Nachbar"],
    ] as const) {
      addAssociation(tx, personId, {
        associateId: friend,
        role: "other",
        roleDetail,
      });
    }
  });
  expect(
    after.associationsByPerson
      .get(keptId)
      ?.map((tie) => tie.roleDetail)
      .toSorted()
  ).toEqual(["Nachbar", "Pflegekind"]);
});

test("a child twice in a family takes over a relation that was known once", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const family = addFamily(tx, {
      partner1Id: addPerson(tx, { name: { given: "Karl" } }),
    });
    addChild(tx, family, kept, { relationToPartner1: "unknown" });
    const row = addChild(tx, family, other, { relationToPartner1: "adopted" });
    tx.update(familyChildren, row, {
      extensions: [{ tag: "_NOTE", value: "Akte 12" }],
    });
  });
  expect(after.familiesByChild.get(keptId)).toMatchObject([
    {
      extensions: [{ tag: "_NOTE", value: "Akte 12" }],
      relationToPartner1: "adopted",
    },
  ]);
});

test("a picture told twice already gets no third telling", async () => {
  const { after, kept: keptId } = await mergedTwins((tx, { kept, other }) => {
    const picture = addPicture(tx);
    linkMedia(tx, picture, { id: kept, kind: "person" });
    for (const id of [kept, other]) {
      linkMedia(
        tx,
        picture,
        { id, kind: "person" },
        { caption: "Hochzeit", cropRect: FACE }
      );
    }
  });
  expect(
    after.mediaLinksByTarget
      .get(`person:${keptId}`)
      ?.map((link) => link.caption)
  ).toEqual([null, "Hochzeit"]);
});

// A family with one parent says nothing about the other place: "biological"
// there is only what a new row holds.
const RELATIONS = [
  { alone: "biological", couple: "unknown", expected: "unknown" },
  { alone: "biological", couple: "adopted", expected: "adopted" },
  { alone: "foster", couple: "unknown", expected: "foster" },
  // A file's "adopted" stands at both places of a family with one parent.
  { alone: "adopted", couple: "biological", expected: "biological" },
] as const;

for (const { alone, couple, expected } of RELATIONS) {
  for (const keeps of ["alone", "couple"] as const) {
    test(`${alone} at an empty place and ${couple} are ${expected}, ${keeps} kept`, async () => {
      const store = await open();
      const ids = await store.write((tx) => {
        const partner1Id = addPerson(tx, { name: { given: "Karl" } });
        const partner2Id = addPerson(tx, { name: { given: "Maria" } });
        const child = addPerson(tx, { name: { given: "Anna" } });
        const ofOne = addFamily(tx, { partner1Id });
        // The places the other way round: the mapping has to follow.
        const ofTwo = addFamily(tx, {
          partner1Id: partner2Id,
          partner2Id: partner1Id,
        });
        addChild(tx, ofOne, child, { relationToPartner2: alone });
        addChild(tx, ofTwo, child, { relationToPartner1: couple });
        return { child, ofOne, ofTwo, partner2Id };
      });
      const [keepId, otherId] =
        keeps === "alone" ? [ids.ofOne, ids.ofTwo] : [ids.ofTwo, ids.ofOne];
      const before = await store.snapshot();
      const ties = new ChildTies();
      await store.write((tx) => {
        mergeFamilies(tx, before, keepId, [otherId], ties);
      });
      expect(ties.clashes).toEqual([]);
      const after = await store.snapshot();
      const [row, ...more] = after.familiesByChild.get(ids.child) ?? [];
      expect(more).toEqual([]);
      const place = after.partnersByFamily
        .get(keepId)
        ?.find((partner) => partner.personId === ids.partner2Id)?.slot;
      expect(
        place === 1 ? row?.relationToPartner1 : row?.relationToPartner2
      ).toBe(expected);
      expect(
        place === 1 ? row?.relationToPartner2 : row?.relationToPartner1
      ).toBe("biological");
    });
  }
}
