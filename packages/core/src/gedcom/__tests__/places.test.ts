import { describe, expect, test } from "bun:test";

import { fromGedcom } from "../../dates";
import { PLACE_TYPES } from "../../schema";
import {
  addCitation,
  addEvent,
  addNote,
  addPerson,
  addPlace,
  addPlaceName,
  addSource,
} from "../../store/commands";
import { META_KEYS, openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { exportGedcom } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import { decodePlaceTypeHint, encodePlaceType } from "../shared/vocabulary.ts";
import { AHNENBLATT_GED } from "./fixtures/ahnenblatt.ts";
import { describeTree, fixedNow, importBytes, importText } from "./helpers.ts";

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";
const HEADER_7 = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";
const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];

type Snapshot = Awaited<ReturnType<typeof importText>>["snapshot"];

const placeOf = (snapshot: Snapshot, name: string) => {
  const found = [...snapshot.places.values()].filter(
    (place) => place.name === name
  );
  expect(found).toHaveLength(1);
  const [place] = found;
  if (!place) {
    throw new Error(`No place ${name}`);
  }
  return place;
};

const namesOf = (snapshot: Snapshot, name: string) =>
  (snapshot.placeNamesByPlace.get(placeOf(snapshot, name).id) ?? []).map(
    (row) => [row.name, row.language, row.dateValue]
  );

describe("place records: GEDCOM-L `_LOC`", () => {
  test("a record becomes one place with everything it says", async () => {
    const { report, snapshot } = await importText(AHNENBLATT_GED);
    expect(report.warnings).toEqual([]);
    const town = placeOf(snapshot, "Chełmno");
    const county = placeOf(snapshot, "Kreis Kulm");
    expect(town).toMatchObject({
      gedcomXref: "@L1@",
      govId: "CULULMJO93FI",
      lat: 53.3492,
      lng: 18.4258,
      parentId: county.id,
      type: "city",
    });
    expect(county.parentId).toBe(placeOf(snapshot, "Westpreußen").id);
    expect(placeOf(snapshot, "Gut Althausen").type).toBe("building");
    expect(placeOf(snapshot, "Kirchspiel Kulm").type).toBe("parish");
    expect(namesOf(snapshot, "Chełmno")).toEqual([
      ["Chełmno", "pl", "FROM 1920"],
      ["Kulm", "de", "TO 1920"],
    ]);
    expect(snapshot.notesByTarget.get(`place:${town.id}`)).toMatchObject([
      { body: "Bis 1920 Kreisstadt in Westpreußen." },
    ]);
    const [link] = snapshot.citationLinksByTarget.get(`place:${town.id}`) ?? [];
    expect(snapshot.citations.get(link?.citationId ?? "")?.page).toBe("S. 112");
    // What has no column stays with the place: the name with an
    // abbreviation, the type as written, the postal code, the parish link.
    expect(town.extensions?.map((extension) => extension.tag)).toEqual([
      "_LOC",
      "NAME",
      "TYPE",
      "_POST",
      "_LOC",
    ]);
  });

  test("events find their place by the pointer, or by its names", async () => {
    const { snapshot } = await importText(AHNENBLATT_GED);
    const town = placeOf(snapshot, "Chełmno");
    const places = [...snapshot.events.values()].map((event) => event.placeId);
    expect(places.filter((id) => id === town.id)).toHaveLength(4);
    // "Thorn, Westpreußen" has no record: Thorn is new, the province is not.
    expect(placeOf(snapshot, "Thorn").parentId).toBe(
      placeOf(snapshot, "Westpreußen").id
    );
    // A place no event happened at is kept, too.
    expect(placeOf(snapshot, "Vorwerk Neudorf").gedcomXref).toBe("@L6@");
    expect(snapshot.places.size).toBe(7);
  });

  test("a parentless record takes its jurisdictions from the PLAC line", async () => {
    const { snapshot } = await importText(`${HEADER}0 @I1@ INDI
1 BIRT
2 PLAC Kulm, Kreis Kulm, Westpreußen
3 _LOC @L1@
1 DEAT
2 PLAC Anderswo, Irgendwo
3 _LOC @L1@
0 @L1@ _LOC
1 NAME Kulm
0 TRLR
`);
    expect(snapshot.places.size).toBe(3);
    const town = placeOf(snapshot, "Kulm");
    expect(town.parentId).toBe(placeOf(snapshot, "Kreis Kulm").id);
    for (const event of snapshot.events.values()) {
      expect(event.placeId).toBe(town.id);
    }
  });

  test("a circle of places is broken, a second record id is reported", async () => {
    const { report, snapshot } = await importText(`${HEADER}0 @L1@ _LOC
1 NAME A
1 _LOC @L2@
2 TYPE POLI
0 @L2@ _LOC
1 NAME B
1 _LOC @L1@
2 TYPE POLI
0 @L2@ _LOC
1 NAME Doppelt
0 @L3@ _LOC
1 NAME Selbst
1 _LOC @L3@
0 TRLR
`);
    expect(report.warnings.map((warning) => warning.message)).toEqual([
      "Record id @L2@ is used twice; pointers go to the first",
      "Place @L1@ belongs to itself; the link was dropped",
    ]);
    expect(placeOf(snapshot, "A").parentId).toBeNull();
    expect(placeOf(snapshot, "B").parentId).toBe(placeOf(snapshot, "A").id);
    expect(placeOf(snapshot, "Selbst").parentId).toBeNull();
  });

  test.each(PLACE_TYPES)("type %s is read back from its own label", (type) => {
    expect(decodePlaceTypeHint(encodePlaceType(type))).toBe(type);
  });
});

/** The tag an event was imported with is not part of what was entered. */
const withoutTags = (tree: unknown): unknown =>
  JSON.parse(
    JSON.stringify(tree, (key, entry: unknown) =>
      key === "gedcomTag" ? undefined : entry
    )
  );

const villageTree = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const country = addPlace(tx, {
      lat: 51,
      lng: 10,
      name: "Deutschland",
      type: "country",
    });
    const town = addPlace(tx, {
      govId: "LINTHAJO61KB",
      lat: 51.05,
      lng: 12.8,
      name: "Lindenthal",
      parentId: country,
      type: "village",
    });
    addPlace(tx, { name: "Ohne Ereignis", parentId: country });
    addPlaceName(tx, country, { language: "fr", name: "Allemagne" });
    addPlaceName(tx, town, {
      date: fromGedcom("TO 1650"),
      name: "Lindendahl",
    });
    addNote(tx, { id: town, kind: "place" }, "Mühle seit 1540 belegt.");
    const source = addSource(tx, { title: "Ortschronik" });
    addCitation(tx, {
      page: "S. 7",
      sourceId: source,
      targets: [{ id: town, kind: "place" }],
    });
    const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
    addEvent(tx, {
      isPrimary: true,
      placeId: town,
      principalId: anna,
      type: "birth",
    });
    tx.setMeta(META_KEYS.homePersonId, anna);
  });
  return await store.snapshot();
};

describe("place records: a tree made in Urahn", () => {
  test.each(VERSIONS)(
    "%s: nothing about a place is lost any more",
    async (version) => {
      const snapshot = await villageTree();
      const exported = exportGedcom(snapshot, { now: fixedNow, version });
      expect(exported.warnings).toEqual([]);
      const second = await importBytes(exported.bytes);
      expect(second.report.warnings).toEqual([]);
      expect(withoutTags(describeTree(second.snapshot, new Set()))).toEqual(
        withoutTags(describeTree(snapshot, new Set()))
      );
      const again = exportGedcom(second.snapshot, { now: fixedNow, version });
      expect(again.text).toBe(exported.text);
    }
  );

  test("7.0 says with standard structures what it can", async () => {
    const { text } = exportGedcom(await villageTree(), {
      now: fixedNow,
      version: "7.0",
    });
    expect(text).toContain(
      [
        "2 PLAC Lindenthal, Deutschland",
        "3 MAP",
        "4 LATI N51.05",
        "4 LONG E12.8",
        "3 EXID LINTHAJO61KB",
        "4 TYPE https://gov.genealogy.net/",
        "3 TRAN Lindenthal, Allemagne",
        "4 LANG fr",
        "3 _LOC @L2@",
        "",
      ].join("\n")
    );
    expect(text).toContain(
      [
        "0 @L2@ _LOC",
        "1 NAME Lindenthal",
        "1 NAME Lindendahl",
        "2 DATE TO 1650",
        "1 TYPE Village",
        "1 _GOV LINTHAJO61KB",
        "1 MAP",
        "2 LATI N51.05",
        "2 LONG E12.8",
        "1 _LOC @L1@",
        "2 TYPE POLI",
        "1 SOUR @S1@",
        "2 PAGE S. 7",
        "1 NOTE Mühle seit 1540 belegt.",
        "",
      ].join("\n")
    );
    expect(text).toContain("0 @L3@ _LOC\n1 NAME Ohne Ereignis\n");
    expect(text).toContain("2 TAG _LOC https://urahn.app/gedcom/ext/_LOC\n");
  });

  test("5.5.1 keeps to the GEDCOM-L spelling", async () => {
    const { text } = exportGedcom(await villageTree(), {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(
      "2 PLAC Lindenthal, Deutschland\n3 MAP\n4 LATI N51.05\n4 LONG E12.8\n3 _GOV LINTHAJO61KB\n3 _LOC @L2@\n"
    );
    expect(text).not.toContain("EXID");
    expect(text).not.toContain("TRAN");
  });
});

describe("place records: GEDCOM 7 structures of other programs", () => {
  test("EXID of the GOV gazetteer and TRAN of a PLAC are read", async () => {
    const { snapshot } = await importText(`${HEADER_7}0 @I1@ INDI
1 BIRT
2 PLAC Köln, Deutschland
3 LANG de
3 TRAN Cologne, Germany
4 LANG en
3 TRAN Cologne, Allemagne
4 LANG fr
3 EXID KOLOLNJO30LW
4 TYPE https://gov.genealogy.net/
3 EXID 12345
4 TYPE https://www.familysearch.org/places/
0 TRLR
`);
    expect(placeOf(snapshot, "Köln").govId).toBe("KOLOLNJO30LW");
    expect(namesOf(snapshot, "Köln")).toEqual([
      ["Cologne", "en", null],
      ["Cologne", "fr", null],
    ]);
    expect(namesOf(snapshot, "Deutschland")).toEqual([
      ["Germany", "en", null],
      ["Allemagne", "fr", null],
    ]);
    const [birth] = snapshot.events.values();
    // The language of the line and the other id have no column.
    expect(birth?.extensions).toEqual([
      {
        children: [
          { tag: "LANG", value: "de" },
          {
            children: [
              { tag: "TYPE", value: "https://www.familysearch.org/places/" },
            ],
            tag: "EXID",
            value: "12345",
          },
        ],
        tag: "PLAC",
      },
    ]);
  });
});
