import { describe, expect, test } from "bun:test";

import {
  addCitation,
  addEvent,
  addName,
  addNote,
  addSource,
  birthOf,
  citationsFor,
  createDemoTree,
  deathOf,
  displayName,
  events as eventsTable,
  importGedcom,
  linkMedia,
  mediaItems,
  openTreeStore,
  persons,
  phoneticKeys,
  targetKey,
} from "@urahn/core";
import type { TreeSnapshot, TreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  date,
  fact,
  seededStore,
} from "../../../../components/editors/__tests__/fixture";
import { personMedia } from "../../../../components/panels/media-gallery";
import {
  applyDraft,
  clearedVital,
  createFromDraft,
  diesBeforeBirth,
  differsFrom,
  draftFromSnapshot,
  effectivePortrait,
  emptyDraft,
  eventFieldsOf,
  hasUnnamedEvent,
  newEvent,
  newNameEntry,
  otherEventsOf,
  planDraft,
  rebaseDraft,
  relationKey,
  removesVital,
  suggestedEventTypes,
  vitalEventOf,
  withAddedMedia,
  withMovedName,
  withPrimaryName,
} from "../draft";
import type { PersonDraft } from "../draft";

const demoStore = async (): Promise<{ store: TreeStore; homeId: string }> => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Demo",
  });
  const { homePersonId } = await createDemoTree(store);
  return { homeId: homePersonId, store };
};

const save = async (
  store: TreeStore,
  personId: string,
  draft: PersonDraft
): Promise<TreeSnapshot> => {
  const snapshot = await store.snapshot();
  await store.write((tx) => applyDraft(tx, snapshot, personId, draft));
  return await store.snapshot();
};

const renamed = (draft: PersonDraft, surname: string): PersonDraft => ({
  ...draft,
  names: draft.names.map((entry, index) =>
    index === 0 ? { ...entry, surname } : entry
  ),
});

describe("person draft: nothing changed", () => {
  test("an untouched draft plans no writes for any demo person", async () => {
    const { store } = await demoStore();
    const snapshot = await store.snapshot();
    const plans = [...snapshot.persons.keys()].map((personId) =>
      planDraft(snapshot, personId, draftFromSnapshot(snapshot, personId))
    );
    expect(plans.length).toBeGreaterThan(30);
    expect(plans.flat()).toEqual([]);
  });

  test("saving an untouched draft writes no statements", async () => {
    const { store, homeId } = await demoStore();
    const snapshot = await store.snapshot();
    const depth = await store.undoDepth();
    const written = await store.write((tx) =>
      applyDraft(tx, snapshot, homeId, draftFromSnapshot(snapshot, homeId))
    );
    expect(written).toBe(0);
    expect(await store.undoDepth()).toBe(depth);
  });

  test("whitespace around a name part is not a change", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const draft = draftFromSnapshot(snapshot, ids.father);
    expect(
      planDraft(snapshot, ids.father, renamed(draft, " Lindner "))
    ).toEqual([]);
  });
});

describe("person draft: names", () => {
  test("a rename updates the name with its phonetic keys", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = renamed(draftFromSnapshot(before, ids.father), "Schmidt");
    expect(planDraft(before, ids.father, draft).map((op) => op.op)).toEqual([
      "update-name",
    ]);
    const after = await save(store, ids.father, draft);
    const [name] = after.namesByPerson.get(ids.father) ?? [];
    expect(displayName(after, ids.father)).toBe("Johann Schmidt");
    expect(name?.soundexSurname).toBe(phoneticKeys("Schmidt").soundex);
    expect(name?.cologneSurname).toBe(phoneticKeys("Schmidt").cologne);
    expect(name?.soundexGiven).toBe(phoneticKeys("Johann").soundex);
  });

  test("a further name is appended and keeps the primary one", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.mother);
    const married = { ...newNameEntry(false), surname: "Lindner" };
    const blank = newNameEntry(false);
    const after = await save(store, ids.mother, {
      ...draft,
      names: [...draft.names, married, blank],
    });
    const names = after.namesByPerson.get(ids.mother) ?? [];
    expect(names.map((name) => name.surname)).toEqual(["Weber", "Lindner"]);
    expect(names.map((name) => name.isPrimary)).toEqual([true, false]);
    expect(names[1]?.type).toBe("married");
  });

  test("choosing another primary name swaps the flags in one plan", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) =>
      addName(tx, ids.mother, {
        sortOrder: 1,
        surname: "Lindner",
        type: "married",
      })
    );
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.mother);
    const second = draft.names[1]?.key ?? "";
    const after = await save(store, ids.mother, {
      ...draft,
      names: withPrimaryName(draft.names, second),
    });
    const names = after.namesByPerson.get(ids.mother) ?? [];
    expect(names.map((name) => name.surname)).toEqual(["Lindner", "Weber"]);
    expect(names.filter((name) => name.isPrimary)).toHaveLength(1);
    expect(displayName(after, ids.mother)).toBe("Lindner");
  });

  test("call name and nickname move to the new primary name", () => {
    const names = withPrimaryName(
      [
        {
          ...newNameEntry(true),
          callName: "Hermann",
          given: "Karl Hermann",
          key: "a",
          nickname: "Manni",
          surname: "Wolf",
        },
        {
          ...newNameEntry(false),
          given: "Karl Hermann",
          key: "b",
          surname: "Lang",
        },
      ],
      "b"
    );
    expect(
      names.map((name) => [name.key, name.callName, name.nickname])
    ).toEqual([
      ["b", "Hermann", "Manni"],
      ["a", "", ""],
    ]);
  });

  test("a call name that is none of the new primary's given names stays", () => {
    const born = { ...newNameEntry(true), callName: "Peter", given: "Peter" };
    const changed = { ...newNameEntry(false), given: "Petra Maria" };
    const [primary, former] = withPrimaryName([born, changed], changed.key);
    expect(primary?.callName).toBe("");
    expect(former?.callName).toBe("Peter");
  });

  test("removing a further name deletes only that row", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) =>
      addName(tx, ids.mother, { sortOrder: 1, surname: "Lindner" })
    );
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.mother);
    const plan = planDraft(before, ids.mother, {
      ...draft,
      names: draft.names.slice(0, 1),
    });
    expect(plan.map((op) => op.op)).toEqual(["remove-name"]);
  });

  test("a further name that is nothing but its citation stays", async () => {
    const { store, ids } = await seededStore();
    // "1 NAME" with a source and nothing else, as a file may bring it.
    await store.write((tx) => {
      const id = addName(tx, ids.mother, { sortOrder: 1 });
      const sourceId = addSource(tx, { title: "Taufbuch" });
      addCitation(tx, { sourceId, targets: [{ id, kind: "name" }] });
    });
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.mother);
    expect(planDraft(before, ids.mother, draft)).toEqual([]);
    const after = await save(store, ids.mother, renamed(draft, "Wagner"));
    expect(after.namesByPerson.get(ids.mother)).toHaveLength(2);
  });

  test("a name written only in another script is stored", async () => {
    const { store, ids } = await seededStore();
    const draft = draftFromSnapshot(await store.snapshot(), ids.mother);
    const after = await save(store, ids.mother, {
      ...draft,
      names: [
        ...draft.names,
        {
          ...newNameEntry(false),
          forms: [{ given: "德庸", language: "zh", surname: "孔" }],
        },
      ],
    });
    expect(after.namesByPerson.get(ids.mother)?.[1]?.forms).toMatchObject([
      { given: "德庸", surname: "孔" },
    ]);
  });

  test("the primary name stays in front when further names move", () => {
    const names = [
      newNameEntry(true),
      newNameEntry(false),
      newNameEntry(false),
    ];
    const [first = "", second = "", third = ""] = names.map(
      (entry) => entry.key
    );
    const keys = (key: string, direction: -1 | 1) =>
      withMovedName(names, key, direction).map((entry) => entry.key);
    expect(keys(third, -1)).toEqual([first, third, second]);
    expect(keys(second, -1)).toEqual([first, second, third]);
    expect(keys(first, 1)).toEqual([first, second, third]);
  });
});

describe("person draft: vital events", () => {
  test("clearing the birth soft-deletes the event", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const birthId = birthOf(before, ids.karl)?.id ?? "";
    const draft = draftFromSnapshot(before, ids.karl);
    const cleared: PersonDraft = {
      ...draft,
      vitals: { ...draft.vitals, birth: { ...draft.vitals.birth, date: null } },
    };
    expect(planDraft(before, ids.karl, cleared)).toEqual([
      { eventId: birthId, op: "delete-event" },
    ]);
    const after = await save(store, ids.karl, cleared);
    expect(after.events.has(birthId)).toBe(false);
    expect(birthOf(after, ids.karl)).toBeUndefined();
    expect(after.participationsByPerson.get(ids.karl) ?? []).toEqual([]);
  });

  test("a birth without its date keeps its citation until it is removed", async () => {
    const { store, ids } = await seededStore();
    const id = birthOf(await store.snapshot(), ids.karl)?.id ?? "";
    await store.write((tx) => {
      const sourceId = addSource(tx, { title: "Taufbuch" });
      addCitation(tx, { sourceId, targets: [{ id, kind: "event" }] });
    });
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.karl);
    const undated: PersonDraft = {
      ...draft,
      vitals: { ...draft.vitals, birth: clearedVital(draft.vitals.birth) },
    };
    expect(removesVital(before, ids.karl, undated, "birth")).toBe(false);
    expect(planDraft(before, ids.karl, undated)).toEqual([
      { eventId: id, op: "update-event", patch: { date: null } },
    ]);
    const removed = { ...undated, removedEvents: [id] };
    expect(removesVital(before, ids.karl, removed, "birth")).toBe(true);
    expect(planDraft(before, ids.karl, removed)).toEqual([
      { eventId: id, op: "delete-event" },
    ]);
  });

  test("a death that says nothing but that it happened can be removed", async () => {
    const { store, ids } = await seededStore();
    // "1 DEAT Y" in a GEDCOM file.
    const id = await store.write((tx) => fact(tx, ids.karl, "death"));
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.karl);
    expect(removesVital(before, ids.karl, draft, "death")).toBe(false);
    expect(planDraft(before, ids.karl, draft)).toEqual([]);
    const after = await save(store, ids.karl, {
      ...draft,
      removedEvents: [id],
    });
    expect(deathOf(after, ids.karl)).toBeUndefined();
  });

  test("a death without its date keeps the age it names", async () => {
    const { store } = await seededStore();
    await importGedcom(
      { store },
      new TextEncoder().encode(
        [
          "0 HEAD",
          "1 GEDC",
          "2 VERS 7.0",
          "0 @I1@ INDI",
          "1 NAME Ahn /Lindner/",
          "1 DEAT",
          "2 DATE 1900",
          "2 AGE 60y",
          "0 TRLR",
        ].join("\n")
      )
    );
    const before = await store.snapshot();
    const personId =
      [...before.persons.keys()].find(
        (id) => displayName(before, id) === "Ahn Lindner"
      ) ?? "";
    const draft = draftFromSnapshot(before, personId);
    const undated: PersonDraft = {
      ...draft,
      vitals: { ...draft.vitals, death: clearedVital(draft.vitals.death) },
    };
    const after = await save(store, personId, undated);
    expect(deathOf(after, personId)?.dateValue).toBeNull();
  });

  test("a date typed for somebody recorded as not dead makes a death beside it", async () => {
    const { store, ids } = await seededStore();
    const id = await store.write((tx) => {
      const eventId = fact(tx, ids.karl, "death");
      tx.update(eventsTable, eventId, { isNegated: true });
      const sourceId = addSource(tx, { title: "Familienbuch" });
      addCitation(tx, { sourceId, targets: [{ id: eventId, kind: "event" }] });
      return eventId;
    });
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.karl);
    expect(draft.vitals.death.eventId).toBeNull();
    expect(otherEventsOf(before, ids.karl).map((event) => event.id)).toContain(
      id
    );
    const after = await save(store, ids.karl, {
      ...draft,
      vitals: {
        ...draft.vitals,
        death: { ...draft.vitals.death, date: date("1801") },
      },
    });
    const death = deathOf(after, ids.karl);
    expect(death?.dateValue).toBe("1801");
    expect(death?.isNegated).toBe(false);
    expect(after.events.get(id)?.isNegated).toBe(true);
    expect(citationsFor(after, "event", id)).toHaveLength(1);
  });

  test("adding a death creates the event with its principal", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.karl);
    const after = await save(store, ids.karl, {
      ...draft,
      vitals: {
        ...draft.vitals,
        death: {
          ...draft.vitals.death,
          cause: " Fieber ",
          date: date("3.4.1790"),
        },
      },
    });
    const death = deathOf(after, ids.karl);
    expect(death?.type).toBe("death");
    expect(death?.isPrimary).toBe(true);
    expect(death?.cause).toBe("Fieber");
    expect(death?.dateValue).toBe("3 APR 1790");
    const principals = (
      after.participantsByEvent.get(death?.id ?? "") ?? []
    ).filter((row) => row.role === "principal");
    expect(principals.map((row) => row.personId)).toEqual([ids.karl]);
  });

  test("changing a date patches only that field of the stored event", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.father);
    const plan = planDraft(before, ids.father, {
      ...draft,
      vitals: {
        ...draft.vitals,
        birth: { ...draft.vitals.birth, date: date("13.3.1700") },
      },
    });
    expect(plan).toEqual([
      {
        eventId: birthOf(before, ids.father)?.id ?? "",
        op: "update-event",
        patch: { date: date("13.3.1700") },
      },
    ]);
  });

  test("a row whose event changed beside the draft is not written", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const stale = draftFromSnapshot(before, ids.karl);
    const after = await save(store, ids.karl, {
      ...stale,
      vitals: {
        ...stale.vitals,
        death: { ...stale.vitals.death, date: date("1790") },
      },
    });
    expect(planDraft(after, ids.karl, stale)).toEqual([]);
    const now = draftFromSnapshot(after, ids.karl);
    const rebased = rebaseDraft(stale, stale, now);
    expect(rebased.vitals.death.eventId).toBe(
      vitalEventOf(after, ids.karl, "death")?.id ?? null
    );
    expect(rebaseDraft(rebased, now, now)).toBe(rebased);
  });

  test("a row nobody typed in follows what a dialog wrote to its event", async () => {
    const { store, ids } = await seededStore();
    const before = draftFromSnapshot(await store.snapshot(), ids.father);
    const typed = {
      ...before,
      vitals: {
        ...before.vitals,
        death: { ...before.vitals.death, cause: "Fieber" },
      },
    };
    // The dialog dates the birth anew and gives the death a place.
    const moved = {
      ...before,
      vitals: {
        birth: { ...before.vitals.birth, date: date("13.3.1700") },
        death: { ...before.vitals.death, placeId: "somewhere" },
      },
    };
    const rebased = rebaseDraft(typed, before, moved);
    expect(rebased.vitals.birth).toEqual(moved.vitals.birth);
    // What was typed stays as typed; the row is not settled, so no dialog
    // can have opened for it.
    expect(rebased.vitals.death).toEqual(typed.vitals.death);
  });

  test("a death before the birth is flagged", async () => {
    const { store, ids } = await seededStore();
    const draft = draftFromSnapshot(await store.snapshot(), ids.father);
    expect(diesBeforeBirth(draft)).toBe(false);
    expect(
      diesBeforeBirth({
        ...draft,
        vitals: {
          ...draft.vitals,
          death: { ...draft.vitals.death, date: date("1650") },
        },
      })
    ).toBe(true);
  });

  test("an open date does not speak against the other", () => {
    const { vitals } = emptyDraft();
    const flagged = (born: string, died: string) =>
      diesBeforeBirth({
        ...emptyDraft(),
        vitals: {
          birth: { ...vitals.birth, date: date(born) },
          death: { ...vitals.death, date: date(died) },
        },
      });
    expect(flagged("1860", "nach 1820")).toBe(false);
    expect(flagged("vor 1860", "1820")).toBe(false);
    expect(flagged("nach 1860", "1820")).toBe(true);
    expect(flagged("1860", "vor 1820")).toBe(true);
  });
});

describe("person draft: flags and family", () => {
  test("sex, living and private are patched sparsely", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, ids.anna);
    expect(
      planDraft(before, ids.anna, { ...draft, living: "deceased", sex: "X" })
    ).toEqual([{ op: "update-person", patch: { isLiving: false, sex: "X" } }]);
  });

  test("a parent relation and an unlink are staged with the rest", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const [link] = before.familiesByChild.get(ids.anna) ?? [];
    const draft = draftFromSnapshot(before, ids.anna);
    const adopted = await save(store, ids.anna, {
      ...draft,
      relations: { [relationKey(link?.id ?? "", 2)]: "adopted" },
    });
    const [stored] = adopted.familiesByChild.get(ids.anna) ?? [];
    expect(stored?.relationToPartner2).toBe("adopted");
    expect(stored?.relationToPartner1).toBe("biological");

    const left = await save(store, ids.anna, {
      ...draftFromSnapshot(adopted, ids.anna),
      removedChildLinks: [link?.id ?? "", "not-a-link"],
    });
    expect(left.familiesByChild.get(ids.anna) ?? []).toEqual([]);
    expect(left.childrenByFamily.get(ids.family)).toHaveLength(1);
  });

  test("leaving a union and removing a child touch only own rows", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const ownRow = (before.partnersByFamily.get(ids.secondFamily) ?? []).find(
      (row) => row.personId === ids.father
    );
    const foreignRow = (
      before.partnersByFamily.get(ids.secondFamily) ?? []
    ).find((row) => row.personId === ids.secondWife);
    const [annaLink] = before.familiesByChild.get(ids.anna) ?? [];
    const plan = planDraft(before, ids.father, {
      ...draftFromSnapshot(before, ids.father),
      removedChildLinks: [annaLink?.id ?? ""],
      removedPartnerRows: [ownRow?.id ?? "", foreignRow?.id ?? ""],
    });
    expect(plan).toEqual([
      { linkId: annaLink?.id ?? "", op: "remove-child-link" },
      { op: "remove-partner-row", rowId: ownRow?.id ?? "" },
    ]);
  });
});

describe("person draft: one undoable step", () => {
  test("a single undo restores names, flags, events and links", async () => {
    const { store, homeId } = await demoStore();
    const before = await store.snapshot();
    const draft = draftFromSnapshot(before, homeId);
    const [link] = before.familiesByChild.get(homeId) ?? [];
    const depth = await store.undoDepth();
    const edited: PersonDraft = {
      ...renamed(draft, "Umbenannt"),
      isPrivate: !draft.isPrivate,
      addedEvents: [{ ...newEvent("bar_mitzvah"), date: date("1.1.1999") }],
      names: [
        ...renamed(draft, "Umbenannt").names,
        { ...newNameEntry(false), given: "Alias" },
      ],
      removedChildLinks: link ? [link.id] : [],
      sex: "X",
      vitals: {
        ...draft.vitals,
        birth: { ...draft.vitals.birth, date: null, placeId: null },
      },
    };
    const kinds = new Set(planDraft(before, homeId, edited).map((op) => op.op));
    expect(kinds.has("update-person")).toBe(true);
    expect(kinds.has("update-name")).toBe(true);
    expect(kinds.has("add-name")).toBe(true);
    expect(kinds.has("add-event")).toBe(true);

    const after = await save(store, homeId, edited);
    expect(await store.undoDepth()).toBe(depth + 1);
    expect(displayName(after, homeId)).toContain("Umbenannt");
    expect(after.persons.get(homeId)?.sex).toBe("X");
    expect(otherEventsOf(after, homeId).map((event) => event.type)).toContain(
      "bar_mitzvah"
    );

    expect(await store.undo()).toBe(true);
    const restored = await store.snapshot();
    expect(await store.undoDepth()).toBe(depth);
    expect(planDraft(restored, homeId, draft)).toEqual([]);
    expect(displayName(restored, homeId)).toBe(displayName(before, homeId));
    expect(restored.namesByPerson.get(homeId)).toHaveLength(
      before.namesByPerson.get(homeId)?.length ?? 0
    );
    expect(restored.events.size).toBe(before.events.size);
    expect(restored.familiesByChild.get(homeId)?.length).toBe(
      before.familiesByChild.get(homeId)?.length
    );
    expect(birthOf(restored, homeId)?.id).toBe(birthOf(before, homeId)?.id);
  });
});

const named = (given: string, surname: string): PersonDraft => {
  const draft = emptyDraft();
  return {
    ...draft,
    names: draft.names.map((entry) => ({ ...entry, given, surname })),
    sex: "F",
    vitals: {
      ...draft.vitals,
      birth: { ...draft.vitals.birth, date: date("2.2.1728") },
    },
  };
};

describe("person draft: creating a person", () => {
  test("an empty draft is clean, a typed one is dirty", () => {
    const initial = emptyDraft();
    expect(differsFrom(initial, initial)).toBe(false);
    expect(differsFrom(named("Eva", ""), initial)).toBe(true);
  });

  test("creates the person with name and birth in one step", async () => {
    const { store } = await seededStore();
    const depth = await store.undoDepth();
    const personId = await store.write((tx) =>
      createFromDraft(tx, named("Lena", "Lindner"))
    );
    const after = await store.snapshot();
    expect(await store.undoDepth()).toBe(depth + 1);
    expect(displayName(after, personId)).toBe("Lena Lindner");
    expect(after.persons.get(personId)?.sex).toBe("F");
    expect(birthOf(after, personId)?.isPrimary).toBe(true);
    expect(after.namesByPerson.get(personId)?.[0]?.isPrimary).toBe(true);
  });

  test("a person without any name part gets no name row", async () => {
    const { store } = await seededStore();
    const personId = await store.write((tx) =>
      createFromDraft(tx, emptyDraft())
    );
    const after = await store.snapshot();
    expect(after.persons.has(personId)).toBe(true);
    expect(after.namesByPerson.get(personId) ?? []).toEqual([]);
  });
});

const catalogue = async (store: TreeStore, name: string): Promise<string> =>
  await store.write((tx) =>
    tx.insert(mediaItems, {
      byteSize: 1,
      fileExtension: "jpg",
      mimeType: "image/jpeg",
      originalName: name,
      sha256: name.padEnd(64, "0"),
      title: name,
    })
  );

const linksOf = (snapshot: TreeSnapshot, personId: string) =>
  snapshot.mediaLinksByTarget.get(targetKey("person", personId)) ?? [];

const notesOf = (snapshot: TreeSnapshot, personId: string) =>
  snapshot.notesByTarget.get(targetKey("person", personId)) ?? [];

describe("person draft: media and notes", () => {
  test("added files, captions and the portrait are written on save only", async () => {
    const { store, ids } = await seededStore();
    const photo = await catalogue(store, "photo");
    const letter = await catalogue(store, "letter");
    const before = await store.snapshot();
    expect(linksOf(before, ids.anna)).toEqual([]);
    const depth = await store.undoDepth();
    const draft: PersonDraft = {
      ...draftFromSnapshot(before, ids.anna),
      addedMedia: [
        { caption: " Anna 1750 ", key: "a", mediaId: photo },
        { caption: "", key: "b", mediaId: letter },
        { caption: "again", key: "c", mediaId: photo },
      ],
      portraitId: photo,
    };
    const after = await save(store, ids.anna, draft);
    expect(await store.undoDepth()).toBe(depth + 1);
    expect(
      linksOf(after, ids.anna).map((link) => [link.mediaId, link.caption])
    ).toEqual([
      [photo, "Anna 1750"],
      [letter, null],
    ]);
    expect(after.persons.get(ids.anna)?.primaryMediaId).toBe(photo);
    expect(
      planDraft(after, ids.anna, draftFromSnapshot(after, ids.anna))
    ).toEqual([]);

    await store.undo();
    const restored = await store.snapshot();
    expect(linksOf(restored, ids.anna)).toEqual([]);
    expect(restored.persons.get(ids.anna)?.primaryMediaId ?? null).toBeNull();
    expect(restored.media.has(photo)).toBe(true);
  });

  test("removing the portrait's link clears the portrait; captions patch", async () => {
    const { store, ids } = await seededStore();
    const photo = await catalogue(store, "photo");
    const scan = await catalogue(store, "scan");
    await store.write((tx) => {
      linkMedia(tx, photo, { id: ids.anna, kind: "person" });
      linkMedia(tx, scan, { id: ids.anna, kind: "person" }, { sortOrder: 1 });
      tx.update(persons, ids.anna, { primaryMediaId: photo });
    });
    const before = await store.snapshot();
    const [photoLink, scanLink] = linksOf(before, ids.anna);
    const draft: PersonDraft = {
      ...draftFromSnapshot(before, ids.anna),
      mediaCaptions: { [scanLink?.id ?? ""]: "Taufeintrag", gone: "x" },
      removedMediaLinks: [photoLink?.id ?? "", "not-a-link"],
    };
    expect(planDraft(before, ids.anna, draft)).toEqual([
      { op: "update-person", patch: { primaryMediaId: null } },
      { linkId: photoLink?.id ?? "", op: "remove-media-link" },
      { caption: "Taufeintrag", linkId: scanLink?.id ?? "", op: "set-caption" },
    ]);
    const after = await save(store, ids.anna, draft);
    expect(linksOf(after, ids.anna).map((link) => link.caption)).toEqual([
      "Taufeintrag",
    ]);
    expect(after.media.has(photo)).toBe(true);
  });

  test("of a picture linked twice, only the region that is shown changes", async () => {
    const { store, ids } = await seededStore();
    const photo = await catalogue(store, "photo");
    const region = { height: 0.2, width: 0.2, x: 0.1, y: 0.1 };
    const other = { ...region, x: 0.6 };
    await store.write((tx) => {
      const target = { id: ids.anna, kind: "person" } as const;
      linkMedia(tx, photo, target, { cropRect: region });
      linkMedia(tx, photo, target, { cropRect: other, sortOrder: 1 });
      tx.update(persons, ids.anna, { primaryMediaId: photo });
    });
    const before = await store.snapshot();
    const stored = draftFromSnapshot(before, ids.anna);
    const [first, second] = linksOf(before, ids.anna);
    const chosen = { ...region, y: 0.3 };
    expect(
      planDraft(before, ids.anna, {
        ...stored,
        mediaCrops: { [photo]: chosen },
      })
    ).toEqual([{ cropRect: chosen, linkId: first?.id ?? "", op: "set-crop" }]);
    // The page shows the picture once, and it stays the portrait as long as
    // one of the links does.
    expect(personMedia(before, ids.anna).map((item) => item.id)).toEqual([
      photo,
    ]);
    const removedMediaLinks = [first?.id ?? ""];
    expect(
      effectivePortrait(before, ids.anna, { ...stored, removedMediaLinks })
    ).toBe(photo);
    removedMediaLinks.push(second?.id ?? "");
    expect(
      effectivePortrait(before, ids.anna, { ...stored, removedMediaLinks })
    ).toBeNull();
  });

  test("notes are added, changed and deleted in the same step", async () => {
    const { store, ids } = await seededStore();
    const [keep, change, drop, empty] = await store.write((tx) =>
      ["bleibt", "alt", "weg", "leer"].map((body) =>
        addNote(tx, { id: ids.karl, kind: "person" }, body)
      )
    );
    const before = await store.snapshot();
    const depth = await store.undoDepth();
    const draft: PersonDraft = {
      ...draftFromSnapshot(before, ids.karl),
      addedNotes: [
        { body: " Neue Spur ", key: "n1" },
        { body: "   ", key: "n2" },
      ],
      noteBodies: {
        [change ?? ""]: "neu",
        [empty ?? ""]: "  ",
        [keep ?? ""]: "bleibt ",
      },
      removedNotes: [drop ?? ""],
    };
    const after = await save(store, ids.karl, draft);
    expect(await store.undoDepth()).toBe(depth + 1);
    expect(
      notesOf(after, ids.karl)
        .map((note) => note.body)
        .toSorted()
    ).toEqual(["Neue Spur", "bleibt", "neu"]);
  });

  test("a new person gets its media, portrait and notes on creation", async () => {
    const { store } = await seededStore();
    const photo = await catalogue(store, "photo");
    const personId = await store.write((tx) =>
      createFromDraft(tx, {
        ...named("Lena", "Lindner"),
        addedMedia: [{ caption: "", key: "a", mediaId: photo }],
        addedNotes: [{ body: "Aus der Familienbibel", key: "n" }],
        portraitId: photo,
      })
    );
    const after = await store.snapshot();
    expect(linksOf(after, personId).map((link) => link.mediaId)).toEqual([
      photo,
    ]);
    expect(after.persons.get(personId)?.primaryMediaId).toBe(photo);
    expect(notesOf(after, personId).map((note) => note.body)).toEqual([
      "Aus der Familienbibel",
    ]);
  });
});

describe("person draft: events beyond birth and death", () => {
  test("a baptism is an ordinary event, not a fixed row", async () => {
    const { store, ids } = await seededStore();
    const baptism = await store.write((tx) =>
      fact(tx, ids.karl, "baptism", "3.5.1730")
    );
    const snapshot = await store.snapshot();
    const draft = draftFromSnapshot(snapshot, ids.karl);
    expect(Object.keys(draft.vitals).toSorted()).toEqual(["birth", "death"]);
    expect(otherEventsOf(snapshot, ids.karl).map((event) => event.id)).toEqual([
      baptism,
    ]);
    expect(planDraft(snapshot, ids.karl, draft)).toEqual([]);
  });

  test("family events and attended events are not in the list", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    expect(otherEventsOf(snapshot, ids.father)).toEqual([]);
  });

  test("adds a rite of a new type and a custom event with its label", async () => {
    const { store, ids } = await seededStore();
    const before = await store.snapshot();
    const depth = await store.undoDepth();
    const after = await save(store, ids.karl, {
      ...draftFromSnapshot(before, ids.karl),
      addedEvents: [
        { ...newEvent("first_communion"), date: date("1738") },
        {
          ...newEvent("custom"),
          customLabel: " Meisterprüfung ",
          value: "Schmied",
        },
        { ...newEvent("occupation"), customLabel: "ignored", value: "Müller" },
      ],
    });
    expect(await store.undoDepth()).toBe(depth + 1);
    const events = otherEventsOf(after, ids.karl);
    expect(events.map((event) => event.type)).toEqual([
      "first_communion",
      "custom",
      "occupation",
    ]);
    expect(events.map((event) => event.customLabel)).toEqual([
      null,
      "Meisterprüfung",
      null,
    ]);
    expect(events[2]?.value).toBe("Müller");
    expect(events.every((event) => !event.isPrimary)).toBe(true);
    for (const event of events) {
      const rows = after.participantsByEvent.get(event.id) ?? [];
      expect(rows.map((row) => [row.personId, row.role])).toEqual([
        [ids.karl, "principal"],
      ]);
    }
    expect(
      planDraft(after, ids.karl, draftFromSnapshot(after, ids.karl))
    ).toEqual([]);
  });

  test("changes patch only what differs; removal soft-deletes; one undo", async () => {
    const { store, ids } = await seededStore();
    const [baptism, burial] = await store.write((tx) => [
      fact(tx, ids.karl, "baptism", "3.5.1730"),
      fact(tx, ids.karl, "burial", "1790"),
    ]);
    const before = await store.snapshot();
    const stored = before.events.get(baptism ?? "");
    const draft: PersonDraft = {
      ...draftFromSnapshot(before, ids.karl),
      eventEdits: {
        [baptism ?? ""]: {
          ...(stored ? eventFieldsOf(stored) : newEvent("baptism")),
          description: "Hausgeburt, Nottaufe",
          type: "naming",
        },
        gone: newEvent("census"),
      },
      removedEvents: [burial ?? "", "not-an-event"],
    };
    expect(planDraft(before, ids.karl, draft)).toEqual([
      {
        eventId: baptism ?? "",
        op: "update-event",
        patch: { description: "Hausgeburt, Nottaufe", type: "naming" },
      },
      { eventId: burial ?? "", op: "delete-event" },
    ]);
    const depth = await store.undoDepth();
    const after = await save(store, ids.karl, draft);
    expect(otherEventsOf(after, ids.karl).map((event) => event.type)).toEqual([
      "naming",
    ]);
    expect(after.events.has(burial ?? "")).toBe(false);
    expect(await store.undoDepth()).toBe(depth + 1);

    await store.undo();
    const restored = await store.snapshot();
    expect(
      otherEventsOf(restored, ids.karl).map((event) => event.type)
    ).toEqual(["baptism", "burial"]);
    expect(restored.events.get(baptism ?? "")?.description ?? null).toBeNull();
  });

  test("a new person gets its events on creation", async () => {
    const { store } = await seededStore();
    const personId = await store.write((tx) =>
      createFromDraft(tx, {
        ...named("Lena", "Lindner"),
        addedEvents: [{ ...newEvent("naming"), date: date("9.2.1728") }],
      })
    );
    const after = await store.snapshot();
    expect(otherEventsOf(after, personId).map((event) => event.type)).toEqual([
      "naming",
    ]);
    expect(birthOf(after, personId)?.type).toBe("birth");
  });

  test("suggestions follow the project, without birth, death or doubles", async () => {
    const { store, ids } = await seededStore();
    const empty = await store.snapshot();
    expect(suggestedEventTypes(empty, ids.karl, emptyDraft())).toEqual([
      "occupation",
      "residence",
      "education",
      "burial",
    ]);
    await store.write((tx) => {
      fact(tx, ids.anna, "bat_mitzvah", "1739");
      fact(tx, ids.karl, "bat_mitzvah", "1743");
      fact(tx, ids.father, "residence");
      fact(tx, ids.father, "burial", "1760");
      // An engagement on the person's own record, as a file may bring it.
      fact(tx, ids.father, "engagement", "1724");
    });
    const snapshot = await store.snapshot();
    const forMother = suggestedEventTypes(
      snapshot,
      ids.mother,
      draftFromSnapshot(snapshot, ids.mother)
    );
    expect(forMother[0]).toBe("bat_mitzvah");
    expect(forMother).not.toContain("birth");
    expect(forMother).not.toContain("death");
    expect(forMother).not.toContain("marriage");
    expect(forMother).not.toContain("engagement");
    expect(forMother.length).toBeLessThanOrEqual(5);
    const forFather = suggestedEventTypes(
      snapshot,
      ids.father,
      draftFromSnapshot(snapshot, ids.father)
    );
    expect(forFather).not.toContain("burial");
    expect(forFather).toContain("residence");
  });
});

const withCustom = async () => {
  const { store, ids } = await seededStore();
  await store.write((tx) => {
    addEvent(tx, { principalId: ids.karl, type: "custom" });
  });
  const snapshot = await store.snapshot();
  const events = [...snapshot.events.values()].filter(
    (event) => event.type === "custom"
  );
  const [event] = events;
  if (!event) {
    throw new Error("custom event not written");
  }
  return { event, events };
};

describe("hasUnnamedEvent", () => {
  const unnamed = { ...newEvent("custom"), customLabel: "  " };

  test("an event added on the new-person form needs its name", () => {
    expect(hasUnnamedEvent(emptyDraft())).toBe(false);
    expect(hasUnnamedEvent({ ...emptyDraft(), addedEvents: [unnamed] })).toBe(
      true
    );
    expect(
      hasUnnamedEvent({
        ...emptyDraft(),
        addedEvents: [{ ...unnamed, customLabel: "Meisterprüfung" }],
      })
    ).toBe(false);
  });

  test("an event this draft added or changed needs its name, an old one does not", async () => {
    const { event, events } = await withCustom();
    expect(hasUnnamedEvent(emptyDraft(), events)).toBe(false);
    expect(hasUnnamedEvent(emptyDraft(), events, () => true)).toBe(true);
    expect(
      hasUnnamedEvent(
        { ...emptyDraft(), eventEdits: { [event.id]: unnamed } },
        events
      )
    ).toBe(true);
    expect(
      hasUnnamedEvent(
        {
          ...emptyDraft(),
          eventEdits: {
            [event.id]: { ...unnamed, customLabel: "Meisterprüfung" },
          },
        },
        events,
        () => true
      )
    ).toBe(false);
  });

  test("an event that is being removed or is gone does not keep the page from saving", async () => {
    const { event, events } = await withCustom();
    expect(
      hasUnnamedEvent(
        {
          ...emptyDraft(),
          eventEdits: { [event.id]: unnamed },
          removedEvents: [event.id],
        },
        events
      )
    ).toBe(false);
    expect(
      hasUnnamedEvent({ ...emptyDraft(), eventEdits: { gone: unnamed } }, [])
    ).toBe(false);
  });
});

describe("withAddedMedia", () => {
  test("adds to the draft as it is now and keeps what it holds", async () => {
    const { store, ids } = await seededStore();
    const portrait = await catalogue(store, "portrait");
    const old = await catalogue(store, "old");
    const fresh = await catalogue(store, "fresh");
    await store.write((tx) => {
      linkMedia(tx, portrait, { id: ids.anna, kind: "person" });
      linkMedia(tx, old, { id: ids.anna, kind: "person" }, { sortOrder: 1 });
    });
    const snapshot = await store.snapshot();
    const [, oldLink] = linksOf(snapshot, ids.anna);
    // While the file was read in: a caption typed, a file taken off, the
    // portrait chosen.
    const draft: PersonDraft = {
      ...draftFromSnapshot(snapshot, ids.anna),
      mediaCaptions: { some: "Anna 1750" },
      portraitId: portrait,
      removedMediaLinks: [oldLink?.id ?? ""],
    };

    const next = {
      ...draft,
      ...withAddedMedia(snapshot, ids.anna, draft, [
        fresh,
        fresh,
        portrait,
        "unknown",
      ]),
    };
    expect(next.addedMedia).toEqual([
      { caption: "", key: fresh, mediaId: fresh },
    ]);
    expect(next.portraitId).toBe(portrait);
    expect(next.mediaCaptions).toEqual({ some: "Anna 1750" });
    expect(next.removedMediaLinks).toEqual([oldLink?.id ?? ""]);
    // Nothing new the second time.
    expect(withAddedMedia(snapshot, ids.anna, next, [fresh])).toEqual({});
  });

  test("the first picture is the portrait of a person without one; a file taken off can come back", async () => {
    const { store, ids } = await seededStore();
    const photo = await catalogue(store, "photo");
    await store.write((tx) => {
      linkMedia(tx, photo, { id: ids.anna, kind: "person" });
    });
    const snapshot = await store.snapshot();
    const [link] = linksOf(snapshot, ids.anna);
    const draft: PersonDraft = {
      ...draftFromSnapshot(snapshot, ids.anna),
      removedMediaLinks: [link?.id ?? ""],
    };
    expect(withAddedMedia(snapshot, ids.anna, draft, [photo])).toEqual({
      addedMedia: [{ caption: "", key: photo, mediaId: photo }],
      portraitId: photo,
    });
    // Their portrait, taken off and added again, is still their portrait.
    await store.write((tx) => {
      tx.update(persons, ids.anna, { primaryMediaId: photo });
    });
    const withPortrait = await store.snapshot();
    const again: PersonDraft = {
      ...draftFromSnapshot(withPortrait, ids.anna),
      removedMediaLinks: [link?.id ?? ""],
    };
    expect(effectivePortrait(withPortrait, ids.anna, again)).toBeNull();
    expect(
      effectivePortrait(withPortrait, ids.anna, {
        ...again,
        ...withAddedMedia(withPortrait, ids.anna, again, [photo]),
      })
    ).toBe(photo);
    expect(withAddedMedia(snapshot, null, emptyDraft(), [photo])).toEqual({
      addedMedia: [{ caption: "", key: photo, mediaId: photo }],
      portraitId: photo,
    });
  });
});
