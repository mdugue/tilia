import { describe, expect, test } from "bun:test";

import { identityOf } from "../../ids";
import {
  addFamily,
  addPerson,
  addPlace,
  addRepository,
  addSource,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { exportGedcom } from "../index.ts";
import type { GedcomNode, GedcomVersion } from "../index.ts";
import { keptDetails } from "../kept.ts";
import { encode, fixedNow, importBytes, importText } from "./helpers.ts";

/** Record xref → its `UID`, read from the records of an export. */
const uidsOf = (records: readonly GedcomNode[]): Map<string, string> =>
  new Map(
    records.flatMap((record) => {
      const uid = record.children.find(
        (child) => child.tag === "UID" || child.tag === "_UID"
      );
      return record.xref && uid?.value ? [[record.xref, uid.value]] : [];
    })
  );

const madeInUrahn = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
    const karl = addPerson(tx, { name: { given: "Karl" }, sex: "M" });
    addFamily(tx, { partner1Id: karl, partner2Id: anna });
    addPlace(tx, { name: "Lindenthal" });
    const archive = addRepository(tx, { name: "Pfarrarchiv" });
    addSource(tx, { repositoryId: archive, title: "Kirchenbuch" });
  });
  return await store.snapshot();
};

describe("every record leaves with its identity (D-105)", () => {
  test.each(["7.0", "5.5.1"] as GedcomVersion[])(
    "a tree made in Urahn writes each record's own id (%s)",
    async (version) => {
      const snapshot = await madeInUrahn();
      const { records, text } = exportGedcom(snapshot, {
        now: fixedNow,
        version,
      });
      const written = [...uidsOf(records).values()].toSorted();
      const ids = [
        ...snapshot.persons.values(),
        ...snapshot.families.values(),
        ...snapshot.places.values(),
        ...snapshot.repositories.values(),
        ...snapshot.sources.values(),
      ]
        .map(identityOf)
        .toSorted();
      expect(written).toEqual(ids);
      // 5.5.1 has no UID of its own: the same structure as `_UID`.
      expect(text.includes("\n1 UID ")).toBe(version === "7.0");
    }
  );

  test("a file passed on and back keeps every identity", async () => {
    const first = exportGedcom(await madeInUrahn(), {
      now: fixedNow,
      version: "7.0",
    });
    const back = await importBytes(first.bytes);
    for (const person of back.snapshot.persons.values()) {
      // A new row in this project, the identity of the record it was.
      expect(person.uid).not.toBe(person.id);
    }
    const again = exportGedcom(back.snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(uidsOf(again.records)).toEqual(uidsOf(first.records));
  });

  test("a UID that came with a file is written as it came", async () => {
    const { snapshot } = await importText(
      "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Anna\n1 _UID 7D2F1A0C9B8E4F6A8C1D2E3F4A5B6C7D1E2F\n0 TRLR\n"
    );
    const { records, text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    expect(uidsOf(records).get("@I1@")).toBe(
      "7D2F1A0C9B8E4F6A8C1D2E3F4A5B6C7D1E2F"
    );
    const twice = await importBytes(encode(text));
    expect([...twice.snapshot.persons.values()][0]?.uid).toBe(
      "7D2F1A0C9B8E4F6A8C1D2E3F4A5B6C7D1E2F"
    );
  });

  test("a further UID is another identity, not a detail merely kept", async () => {
    const { report, snapshot } = await importText(
      "0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @I1@ INDI\n1 NAME Anna\n1 UID 0192a3b4-0000-7000-8000-000000000001\n1 UID 0192a3b4-0000-7000-8000-000000000002\n0 TRLR\n"
    );
    expect(report.preservedTags).toEqual({});
    expect(keptDetails(snapshot)).toEqual({});
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    const uids = records
      .find((record) => record.tag === "INDI")
      ?.children.filter((child) => child.tag === "UID")
      .map((child) => child.value);
    expect(uids).toEqual([
      "0192a3b4-0000-7000-8000-000000000001",
      "0192a3b4-0000-7000-8000-000000000002",
    ]);
  });
});
