import { expect, test } from "bun:test";

import type { CropRect } from "../../ports";
import {
  citationLinks,
  eventParticipants,
  familyChildren,
  mediaItems,
} from "../../schema";
import { createBunSqliteTestAdapter } from "../../testing";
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

test("a picture at both persons keeps the region and caption of either", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
    const picture = addPicture(tx);
    linkMedia(tx, picture, { id: kept, kind: "person" });
    linkMedia(
      tx,
      picture,
      { id: other, kind: "person" },
      { caption: "Hochzeit", cropRect: FACE }
    );
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(after.mediaLinksByTarget.get(`person:${ids.kept}`)).toMatchObject([
    { caption: "Hochzeit", cropRect: FACE },
  ]);
});

test("two regions of one picture stay two", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
    const picture = addPicture(tx);
    for (const [id, cropRect] of [
      [kept, FACE],
      [other, OTHER_FACE],
    ] as const) {
      linkMedia(tx, picture, { id, kind: "person" }, { cropRect });
    }
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(
    after.mediaLinksByTarget
      .get(`person:${ids.kept}`)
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
    mergeFamilies(tx, before, keepId, otherIds);
  });
  const after = await store.snapshot();
  expect(after.mediaLinksByTarget.get(`family:${keepId}`)).toMatchObject([
    { caption: "Hochzeit", cropRect: FACE },
  ]);
});

test("a citation at both persons keeps who knew it", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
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
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(after.citationLinksByTarget.get(`person:${ids.kept}`)).toMatchObject([
    { informant: "primary" },
  ]);
});

test("a witness entered twice at one event keeps the note", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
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
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(after.participationsByPerson.get(ids.kept)).toMatchObject([
    { age: "32y", note: "in Vertretung" },
  ]);
});

test("ties of one role told differently both stay", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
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
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(
    after.associationsByPerson
      .get(ids.kept)
      ?.map((tie) => tie.roleDetail)
      .toSorted()
  ).toEqual(["Nachbar", "Pflegekind"]);
});

test("a child twice in a family takes over a relation that was known once", async () => {
  const store = await open();
  const ids = await store.write((tx) => {
    const { kept, other } = addTwins(tx);
    const family = addFamily(tx, {
      partner1Id: addPerson(tx, { name: { given: "Karl" } }),
    });
    addChild(tx, family, kept, { relationToPartner1: "unknown" });
    const row = addChild(tx, family, other, { relationToPartner1: "adopted" });
    tx.update(familyChildren, row, {
      extensions: [{ tag: "_NOTE", value: "Akte 12" }],
    });
    return { kept, other };
  });
  const before = await store.snapshot();
  await store.write((tx) => {
    mergePersons(tx, before, ids.kept, ids.other);
  });
  const after = await store.snapshot();
  expect(after.familiesByChild.get(ids.kept)).toMatchObject([
    {
      extensions: [{ tag: "_NOTE", value: "Akte 12" }],
      relationToPartner1: "adopted",
    },
  ]);
});
