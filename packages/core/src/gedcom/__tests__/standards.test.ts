import { describe, expect, test } from "bun:test";

import {
  addEvent,
  addFamily,
  addPerson,
  addPlace,
  addSource,
  updatePerson,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { exportGedcom } from "../index.ts";
import { readStamp, stampNode } from "../shared/stamps.ts";
import {
  encode,
  fixedNow,
  importBytes,
  importText,
  lookups,
  withoutUids,
} from "./helpers.ts";

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";
const HEADER_7 = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";

/** A store whose clock the test moves by hand. */
const openClockedStore = async (start: number) => {
  const clock = { now: start };
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    now: () => clock.now,
  });
  return { clock, store };
};

const unmarriedCouple = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write((tx) => {
    const anna = addPerson(tx, { name: { given: "Anna" }, sex: "F" });
    const karl = addPerson(tx, { name: { given: "Karl" }, sex: "M" });
    addFamily(tx, { partner1Id: karl, partner2Id: anna, type: "unmarried" });
  });
  return await store.snapshot();
};

describe("standard before extension: never married", () => {
  test("7.0 writes NO MARR, 5.5.1 the _STAT other programs know", async () => {
    const snapshot = await unmarriedCouple();
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain("1 WIFE @I1@\n1 NO MARR\n");
    expect(modern.text).not.toContain("_STAT");
    const legacy = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(legacy.text).toContain("1 _STAT Never Married\n");
    for (const exported of [modern, legacy]) {
      const second = await importBytes(exported.bytes);
      const [family] = second.snapshot.families.values();
      expect(family?.type).toBe("unmarried");
      expect(second.snapshot.events.size).toBe(0);
    }
  });

  test("NO MARR with details stays an event and still says the type", async () => {
    const { snapshot } = await importText(`${HEADER_7}0 @F1@ FAM
1 NO MARR
2 DATE TO 1900
0 @F2@ FAM
1 NO MARR
1 _STAT Civil Union
0 @F3@ FAM
1 MARR
2 DATE 1901
1 NO MARR
0 TRLR
`);
    const tree = lookups(snapshot);
    expect(tree.family("@F1@").type).toBe("unmarried");
    expect(tree.familyEvents("@F1@")).toMatchObject([
      { dateValue: "TO 1900", isNegated: true, type: "marriage" },
    ]);
    expect(tree.family("@F2@").type).toBe("civil_union");
    expect(tree.familyEvents("@F2@")).toMatchObject([{ isNegated: true }]);
    expect(tree.family("@F3@").type).toBe("marriage");
    expect(tree.familyEvents("@F3@")).toHaveLength(2);
  });
});

describe("standard before extension: a shelf mark without an archive", () => {
  test("7.0 writes REPO @VOID@, 5.5.1 _CALN", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) => {
      addSource(tx, { callNumber: "KB 4", title: "Kirchenbuch" });
    });
    const snapshot = await store.snapshot();
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain("1 REPO @VOID@\n2 CALN KB 4\n");
    expect(modern.text).not.toContain("_CALN");
    const legacy = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(legacy.text).toContain("1 _CALN KB 4\n");
    for (const exported of [modern, legacy]) {
      const second = await importBytes(exported.bytes);
      expect(second.report.warnings).toEqual([]);
      const [source] = second.snapshot.sources.values();
      expect(source).toMatchObject({ callNumber: "KB 4", repositoryId: null });
      expect(source?.extensions).toBeNull();
    }
  });

  test("what else a void repository link says is kept", async () => {
    const text = `${HEADER_7}0 @S1@ SOUR
1 TITL Akte
1 REPO @VOID@
2 CALN A 12
3 MEDI BOOK
2 NOTE im Nachlass
0 TRLR
`;
    const { snapshot } = await importText(text);
    const [source] = snapshot.sources.values();
    expect(source?.callNumber).toBe("A 12");
    const exported = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(exported.text).toContain(
      "1 REPO @VOID@\n2 CALN A 12\n3 MEDI BOOK\n2 NOTE im Nachlass\n"
    );
  });
});

describe("sort dates", () => {
  test("SDATE places an event without a date of its own", async () => {
    const { snapshot } = await importText(`${HEADER_7}0 @I1@ INDI
1 BIRT
2 SDATE 2 FEB 1800
1 CHR
2 DATE 5 FEB 1800
2 SDATE 1 JAN 1700
1 DEAT
2 DATE
3 PHRASE im Krieg
2 SDATE BET 1914 AND 1918
0 TRLR
`);
    const [birth, baptism, death] = lookups(snapshot).eventsOf("@I1@");
    expect(birth?.dateValue).toBeNull();
    expect(birth?.dateSortMin).toBe(
      baptism ? (baptism.dateSortMin ?? 0) - 3 : 0
    );
    expect(birth?.dateSortMax).toBe(birth?.dateSortMin);
    // A real date wins over the sort date.
    expect(baptism?.extensions).toEqual([
      { tag: "SDATE", value: "1 JAN 1700" },
    ]);
    expect(death?.dateValue).toBe("(im Krieg)");
    expect(
      (death?.dateSortMax ?? 0) - (death?.dateSortMin ?? 0)
    ).toBeGreaterThan(1000);
  });
});

describe("creation and change dates", () => {
  const CREATED = Date.UTC(2020, 4, 17, 9, 30, 15);
  const CHANGED = Date.UTC(2024, 10, 2, 18, 5, 59);

  test("a stamp is read back exactly, in both spellings of the time", () => {
    for (const isModern of [true, false]) {
      const written = stampNode("CHAN", CHANGED, isModern);
      expect(written.children[0]?.value).toBe("2 NOV 2024");
      expect(written.children[0]?.children[0]?.value).toBe(
        isModern ? "18:05:59Z" : "18:05:59"
      );
      expect(readStamp(written)).toBe(CHANGED);
    }
  });

  test("records carry CHAN, and CREA once they were changed", async () => {
    const { clock, store } = await openClockedStore(CREATED);
    let karl = "";
    await store.write((tx) => {
      addPerson(tx, { name: { given: "Anna" }, sex: "F" });
      karl = addPerson(tx, { name: { given: "Karl" }, sex: "M" });
      addPlace(tx, { name: "Lindenthal" });
    });
    clock.now = CHANGED;
    await store.write((tx) => {
      updatePerson(tx, karl, { sex: "X" });
    });
    const snapshot = await store.snapshot();
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(withoutUids(modern.text)).toContain(
      "0 @I1@ INDI\n1 NAME Anna\n2 GIVN Anna\n1 SEX F\n1 CHAN\n2 DATE 17 MAY 2020\n3 TIME 09:30:15Z\n"
    );
    expect(withoutUids(modern.text)).toContain(
      "1 SEX X\n1 CREA\n2 DATE 17 MAY 2020\n3 TIME 09:30:15Z\n1 CHAN\n2 DATE 2 NOV 2024\n3 TIME 18:05:59Z\n"
    );
    expect(withoutUids(modern.text)).toContain(
      "0 @L1@ _LOC\n1 NAME Lindenthal\n1 CHAN\n2 DATE 17 MAY 2020\n"
    );
    const legacy = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(legacy.text).toContain(
      "1 _CREA\n2 DATE 17 MAY 2020\n3 TIME 09:30:15\n1 CHAN\n2 DATE 2 NOV 2024\n3 TIME 18:05:59\n"
    );
    for (const exported of [modern, legacy]) {
      const second = await importBytes(exported.bytes);
      const persons = [...second.snapshot.persons.values()];
      expect(
        persons.map((person) => [person.createdAt, person.updatedAt])
      ).toEqual([
        [CREATED, CREATED],
        [CREATED, CHANGED],
      ]);
      const [place] = second.snapshot.places.values();
      expect(place?.updatedAt).toBe(CREATED);
    }
  });

  test("a change date that says more is kept as it is written", async () => {
    const text = `${HEADER}0 @I1@ INDI
1 NAME Anna
1 CHAN
2 DATE 3 MAR 2019
0 @I2@ INDI
1 NAME Karl
1 CHAN
2 DATE 3 MAR 2019
3 TIME 10:00:00
2 NOTE von Hand geprüft
0 TRLR
`;
    const { snapshot } = await importText(text);
    const exported = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(withoutUids(exported.text)).toContain(
      "1 NAME Anna\n2 GIVN Anna\n1 CHAN\n2 DATE 3 MAR 2019\n0 "
    );
    expect(exported.text).toContain(
      "1 CHAN\n2 DATE 3 MAR 2019\n3 TIME 10:00:00\n2 NOTE von Hand geprüft\n"
    );
    expect(exported.text.match(/1 CHAN/gu)).toHaveLength(2);
  });
});

describe("places in a file without living persons", () => {
  test("only the places of exported events and unused places are written", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) => {
      const country = addPlace(tx, { name: "Deutschland" });
      const home = addPlace(tx, { name: "Wohnung Lebend", parentId: country });
      const village = addPlace(tx, { name: "Altdorf", parentId: country });
      addPlace(tx, { name: "Unbenutzt" });
      const living = addPerson(tx, { isLiving: true, name: { given: "Lea" } });
      const dead = addPerson(tx, { isLiving: false, name: { given: "Otto" } });
      addEvent(tx, { placeId: home, principalId: living, type: "residence" });
      addEvent(tx, { placeId: village, principalId: dead, type: "birth" });
    });
    const { records, text } = exportGedcom(await store.snapshot(), {
      excludeLiving: true,
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).not.toContain("Wohnung Lebend");
    expect(
      records
        .filter((record) => record.tag === "_LOC")
        .map((record) => record.children[0]?.value)
    ).toEqual(["Deutschland", "Altdorf", "Unbenutzt"]);
    const second = await importBytes(encode(text));
    expect(second.report.warnings).toEqual([]);
  });
});

describe("creation and change dates: one read, one kept", () => {
  test("a creation date survives next to a change date that is kept", async () => {
    const { snapshot } = await importText(`${HEADER}0 @I1@ INDI
1 NAME Anna
1 CREA
2 DATE 1 JAN 2020
3 TIME 10:00:00
1 CHAN
2 DATE 2 FEB 2021
0 TRLR
`);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain(
      "1 CREA\n2 DATE 1 JAN 2020\n3 TIME 10:00:00Z\n1 CHAN\n2 DATE 2 FEB 2021\n"
    );
  });
});

describe("standard before extension: the line a person founds", () => {
  test("is a FACT with TYPE Lineage in both versions and comes back", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) => {
      addPerson(tx, { lineage: "Hamburg", name: { given: "Johann" } });
      addPerson(tx, { name: { given: "Karl" } });
    });
    const snapshot = await store.snapshot();
    for (const version of ["5.5.1", "7.0"] as const) {
      const exported = exportGedcom(snapshot, { now: fixedNow, version });
      expect(exported.text).toContain("1 FACT Hamburg\n2 TYPE Lineage\n");
      const second = await importBytes(exported.bytes);
      const lines = new Set(
        [...second.snapshot.persons.values()].map((person) => person.lineage)
      );
      expect(lines).toEqual(new Set(["Hamburg", null]));
      expect(second.snapshot.events.size).toBe(0);
    }
  });

  test("a fact that says more than the name stays an event", async () => {
    const { snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 NAME Johann /Wolf/\n1 FACT Hamburg\n2 TYPE Linie\n1 FACT Altona\n2 TYPE Lineage\n2 DATE 1802\n1 FACT Bremen\n2 TYPE Lineage\n0 TRLR\n`
    );
    const [person] = snapshot.persons.values();
    expect(person?.lineage).toBe("Hamburg");
    const values = new Set(
      [...snapshot.events.values()].map((event) => event.value)
    );
    expect(values).toEqual(new Set(["Altona", "Bremen"]));
  });
});
