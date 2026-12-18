import { describe, expect, test } from "bun:test";

import { addName, familyChildren } from "@urahn/core";

import { companionRolesFor, defaultRoleFor } from "../event-draft";
import { planLink, swapPartners } from "../family-plan";
import {
  draftFromName,
  emptyNameDraft,
  isCallNameConsistent,
  isNicknameOnly,
  offersPart,
} from "../name-draft";
import { seededStore } from "./fixture";

describe("event roles", () => {
  test("each kind of event offers the roles that fit it, the likeliest first", () => {
    expect(defaultRoleFor("baptism")).toBe("godparent");
    expect(defaultRoleFor("birth")).toBe("midwife");
    expect(defaultRoleFor("marriage")).toBe("witness");
    expect(defaultRoleFor("death")).toBe("informant");
    expect(defaultRoleFor("occupation")).toBe("witness");
    expect(companionRolesFor("marriage")).not.toContain("midwife");
  });
});

describe("name editor", () => {
  test("reads a stored name and checks the call name", async () => {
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
    expect(draftFromName(existing)).toEqual({
      ...emptyNameDraft(false),
      given: "Hans",
      type: "aka",
    });
    const draft = {
      ...draftFromName(existing),
      callName: "Georg",
      given: "Johann Georg",
    };
    expect(isCallNameConsistent(draft)).toBe(true);
    expect(isCallNameConsistent({ ...draft, callName: "Fritz" })).toBe(false);
  });
  test("call name and nickname are entered at the primary name only", () => {
    const primary = emptyNameDraft(true);
    const further = emptyNameDraft(false);
    expect(offersPart(primary, "nickname")).toBe(true);
    expect(offersPart(primary, "callName")).toBe(true);
    expect(offersPart(further, "nickname")).toBe(false);
    expect(offersPart(further, "callName")).toBe(false);
    expect(offersPart(further, "surname")).toBe(true);
    // One a file brought stays where it can be seen and changed.
    expect(offersPart({ ...further, nickname: "Klausi" }, "nickname")).toBe(
      true
    );
  });

  test("a name of nothing but a nickname is told apart", () => {
    const further = emptyNameDraft(false);
    expect(isNicknameOnly({ ...further, nickname: "Klausi" })).toBe(true);
    expect(
      isNicknameOnly({ ...further, given: "Klaus", nickname: "Klausi" })
    ).toBe(false);
    expect(isNicknameOnly(further)).toBe(false);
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
      planLink(
        snapshot,
        { familyId: ids.family, kind: "child", personId: ids.mother },
        ids.half
      )
    ).toEqual({ familyId: ids.family, kind: "add-child", sortOrder: 2 });
    expect(
      planLink(snapshot, { kind: "partner", personId: ids.anna }, ids.anna)
    ).toEqual({ kind: "none", reason: "self" });
  });
});
