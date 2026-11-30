import { describe, expect, test } from "bun:test";

import {
  addCitation,
  addEvent,
  addName,
  addSource,
  citationsFor,
  displayName,
  familyChildren,
  placeLabel,
} from "@tilia/core";

import {
  draftFromCitation,
  draftFromCitationDefaults,
  qualityOf,
  qualityValueOf,
  saveCitation,
} from "../citation-draft";
import {
  canSaveEvent,
  defaultRoleFor,
  diffParticipants,
  draftFromDefaults,
  draftFromEvent,
  newParticipant,
  saveEvent,
} from "../event-draft";
import { planLink, swapPartners } from "../family-plan";
import {
  draftFromName,
  emptyNameDraft,
  isCallNameConsistent,
  removeName,
  saveName,
} from "../name-draft";
import { date, seededStore } from "./fixture";

describe("event editor", () => {
  test("creates an event with a new place and its companions in one write", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = {
      ...draftFromDefaults({ principalId: ids.karl, type: "baptism" }),
      date: date("3.5.1730"),
      newPlace: { name: "Lindenau", parentId: null },
      participants: [
        newParticipant({
          personId: ids.anna,
          personPhrase: "",
          role: "godparent",
        }),
        newParticipant({
          personId: null,
          personPhrase: " Pfarrer Roth ",
          role: "officiant",
        }),
        newParticipant({ personId: null, personPhrase: "  ", role: "witness" }),
      ],
    };
    const eventId = await store.write((tx) => saveEvent(tx, before, draft));
    const snapshot = await store.snapshot();
    const event = snapshot.events.get(eventId);
    expect(event?.type).toBe("baptism");
    expect(placeLabel(snapshot, event?.placeId)).toBe("Lindenau");
    expect(
      snapshot.participantsByEvent
        .get(eventId)
        ?.map((row) => [row.role, row.personId, row.personPhrase])
    ).toEqual([
      ["principal", ids.karl, null],
      ["godparent", ids.anna, null],
      ["officiant", null, "Pfarrer Roth"],
    ]);
    expect(await store.undo()).toBe(true);
    const undone = await store.snapshot();
    expect(undone.events.has(eventId)).toBe(false);
    expect(undone.places.size).toBe(before.places.size);
  });

  test("editing diffs the companions instead of rewriting them", async () => {
    const { store, ids } = await seededStore();
    const eventId = await store.write((tx) =>
      addEvent(tx, {
        participants: [
          { personId: ids.father, role: "godparent" },
          { personId: null, personPhrase: "Hebamme Grete", role: "midwife" },
        ],
        principalId: ids.half,
        type: "baptism",
      })
    );
    const snapshot = await store.snapshot();
    const draft = draftFromEvent(snapshot, eventId);
    expect(draft?.principalId).toBe(ids.half);
    expect(draft?.participants.map((entry) => entry.role)).toEqual([
      "godparent",
      "midwife",
    ]);
    if (!draft) {
      return;
    }
    const [godparent, midwife] = draft.participants;
    if (!(godparent && midwife)) {
      return;
    }
    const edited = [
      { ...godparent, roleDetail: "Onkel" },
      newParticipant({
        personId: ids.anna,
        personPhrase: "",
        role: "witness",
      }),
    ];
    const stored = snapshot.participantsByEvent.get(eventId) ?? [];
    const diff = diffParticipants(stored, edited);
    expect(diff.removedIds).toEqual([midwife.rowId ?? ""]);
    expect(diff.changed.map((entry) => entry.rowId)).toEqual([godparent.rowId]);
    expect(diff.added.map((entry) => entry.personId)).toEqual([ids.anna]);
    expect(diffParticipants(stored, draft.participants)).toEqual({
      added: [],
      changed: [],
      removedIds: [],
    });

    await store.write((tx) =>
      saveEvent(
        tx,
        snapshot,
        {
          ...draft,
          participants: edited,
          type: "custom",
          customLabel: "Nottaufe",
        },
        eventId
      )
    );
    const after = await store.snapshot();
    expect(after.events.get(eventId)?.customLabel).toBe("Nottaufe");
    expect(
      after.participantsByEvent
        .get(eventId)
        ?.map((row) => [row.role, row.personId, row.roleDetail])
    ).toEqual([
      ["principal", ids.half, null],
      ["godparent", ids.father, "Onkel"],
      ["witness", ids.anna, null],
    ]);
  });

  test("validates the subject and suggests roles", () => {
    expect(canSaveEvent(draftFromDefaults({}), true)).toBe(false);
    expect(canSaveEvent(draftFromDefaults({ principalId: "p" }), true)).toBe(
      true
    );
    const family = draftFromDefaults({ familyId: "f", principalId: "p" });
    expect([family.type, family.principalId]).toEqual(["marriage", null]);
    expect(
      canSaveEvent(
        { ...draftFromDefaults({ principalId: "p" }), type: "custom" },
        true
      )
    ).toBe(false);
    expect(defaultRoleFor("baptism")).toBe("godparent");
    expect(defaultRoleFor("marriage")).toBe("witness");
    expect(defaultRoleFor("death")).toBe("informant");
  });

  test("only the first birth of a person becomes the preferred one", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const second = await store.write((tx) =>
      saveEvent(
        tx,
        snapshot,
        draftFromDefaults({ principalId: ids.anna, type: "birth" })
      )
    );
    const first = await store.write((tx) =>
      saveEvent(
        tx,
        snapshot,
        draftFromDefaults({ principalId: ids.secondWife, type: "birth" })
      )
    );
    const after = await store.snapshot();
    expect(after.events.get(second)?.isPrimary).toBe(false);
    expect(after.events.get(first)?.isPrimary).toBe(true);
  });
});

describe("citation editor", () => {
  test("creates the source along with the citation and its links", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const draft = {
      ...draftFromCitationDefaults({
        targets: [
          { id: ids.anna, kind: "person" },
          { id: ids.marriage, kind: "event" },
        ],
      }),
      newSourceTitle: " Kirchenbuch Lindenau ",
      page: "S. 12",
      quality: qualityValueOf(3),
    };
    const citationId = await store.write((tx) =>
      saveCitation(tx, snapshot, draft)
    );
    const after = await store.snapshot();
    const citation = after.citations.get(citationId);
    expect(after.sources.get(citation?.sourceId ?? "")?.title).toBe(
      "Kirchenbuch Lindenau"
    );
    expect(citation?.quality).toBe(3);
    expect(citationsFor(after, "person", ids.anna).length).toBe(1);
    expect(citationsFor(after, "event", ids.marriage).length).toBe(1);
  });

  test("editing removes dropped links and keeps the rest", async () => {
    const { store, ids } = await seededStore();
    const citationId = await store.write((tx) =>
      addCitation(tx, {
        quality: 1,
        sourceId: addSource(tx, { title: "Bürgerbuch" }),
        targets: [
          { id: ids.anna, kind: "person" },
          { id: ids.karl, kind: "person" },
        ],
      })
    );
    const snapshot = await store.snapshot();
    const draft = draftFromCitation(snapshot, citationId);
    expect(draft?.quality).toBe("1");
    if (!draft) {
      return;
    }
    await store.write((tx) =>
      saveCitation(
        tx,
        snapshot,
        {
          ...draft,
          links: draft.links.filter((link) => link.id !== ids.karl),
          quality: "none",
          transcription: "Anna, Tochter des Johann",
        },
        citationId
      )
    );
    const after = await store.snapshot();
    expect(citationsFor(after, "person", ids.karl)).toEqual([]);
    expect(citationsFor(after, "person", ids.anna)[0]?.transcription).toBe(
      "Anna, Tochter des Johann"
    );
    expect(after.citations.get(citationId)?.quality).toBeNull();
    expect(qualityOf("2")).toBe(2);
  });
});

describe("name editor", () => {
  test("keeps exactly one primary name", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const married = await store.write((tx) =>
      saveName(tx, snapshot, ids.mother, {
        ...emptyNameDraft(false),
        given: "Maria",
        isPrimary: true,
        surname: "Lindner",
      })
    );
    const after = await store.snapshot();
    const names = after.namesByPerson.get(ids.mother) ?? [];
    expect(names.map((name) => [name.surname, name.isPrimary])).toEqual([
      ["Lindner", true],
      ["Weber", false],
    ]);
    expect(displayName(after, ids.mother)).toBe("Maria Lindner");
    expect(names[0]?.type).toBe("married");

    // Deleting the primary name promotes the remaining one.
    expect(
      await store.write((tx) => removeName(tx, after, ids.mother, married))
    ).toBe(true);
    const reverted = await store.snapshot();
    expect(displayName(reverted, ids.mother)).toBe("Maria Weber");
    const [last] = reverted.namesByPerson.get(ids.mother) ?? [];
    expect(last?.isPrimary).toBe(true);
    expect(
      await store.write((tx) =>
        removeName(tx, reverted, ids.mother, last?.id ?? "")
      )
    ).toBe(false);
  });

  test("updates all parts and checks the call name", async () => {
    const { store, ids } = await seededStore();
    const nameId = await store.write((tx) =>
      addName(tx, ids.father, { given: "Hans", type: "aka" })
    );
    const snapshot = await store.snapshot();
    const existing = snapshot.names.get(nameId);
    expect(existing).toBeDefined();
    if (!existing) {
      return;
    }
    const draft = {
      ...draftFromName(existing),
      callName: "Georg",
      given: "Johann Georg",
      surnamePrefix: "von",
    };
    expect(isCallNameConsistent(draft)).toBe(true);
    expect(isCallNameConsistent({ ...draft, callName: "Fritz" })).toBe(false);
    await store.write((tx) =>
      saveName(tx, snapshot, ids.father, draft, nameId)
    );
    const after = await store.snapshot();
    const saved = after.names.get(nameId);
    expect([saved?.given, saved?.callName, saved?.surnamePrefix]).toEqual([
      "Johann Georg",
      "Georg",
      "von",
    ]);
    expect(saved?.isPrimary).toBe(false);
    expect(displayName(after, ids.father)).toBe("Johann Lindner");
  });
});

describe("family commands", () => {
  test("swapping partners carries the children's relations along", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const [anna] = before.childrenByFamily.get(ids.family) ?? [];
    await store.write((tx) => {
      tx.update(familyChildren, anna?.id ?? "", {
        relationToPartner2: "step",
      });
    });
    const snapshot = await store.snapshot();
    await store.write((tx) => {
      swapPartners(tx, snapshot, ids.family);
    });
    const after = await store.snapshot();
    expect(
      after.partnersByFamily
        .get(ids.family)
        ?.map((partner) => [partner.slot, partner.personId])
    ).toEqual([
      [1, ids.mother],
      [2, ids.father],
    ]);
    const [swapped] = after.childrenByFamily.get(ids.family) ?? [];
    expect([swapped?.relationToPartner1, swapped?.relationToPartner2]).toEqual([
      "step",
      "biological",
    ]);
  });

  test("link requests map to the matching plan", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(
      planLink(
        snapshot,
        { familyId: ids.family, kind: "family-child" },
        ids.half
      )
    ).toEqual({ familyId: ids.family, kind: "add-child", sortOrder: 2 });
    expect(
      planLink(
        snapshot,
        { familyId: ids.secondFamily, kind: "family-partner" },
        ids.anna
      )
    ).toEqual({ kind: "none", reason: "family-full" });
    expect(
      planLink(snapshot, { kind: "parent", personId: ids.mother }, ids.karl)
        .kind
    ).toBe("new-family");
    expect(
      planLink(snapshot, { kind: "child", personId: ids.mother }, ids.half)
    ).toEqual({ familyId: ids.family, kind: "add-child", sortOrder: 2 });
    expect(
      planLink(snapshot, { kind: "partner", personId: ids.anna }, ids.anna)
    ).toEqual({ kind: "none", reason: "self" });
  });
});
