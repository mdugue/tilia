import { describe, expect, test } from "bun:test";

import { deletePerson } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { exportGedcom, importGedcom } from "../index.ts";
import { generateGedcom } from "./fixtures/generated.ts";
import {
  encode,
  extraRecordsOf,
  fixedNow,
  importBytes,
  importText,
  lookups,
  withoutUids,
} from "./helpers.ts";

const EMPTY_COUNTS = {
  citations: 0,
  events: 0,
  families: 0,
  media: 0,
  notes: 0,
  persons: 0,
  places: 0,
  repositories: 0,
  sources: 0,
};

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";

const withSubmitter = (xref: string): Uint8Array =>
  encode(
    `${HEADER}0 @I1@ INDI\n1 NAME Anna /Meier/\n0 ${xref} SUBM\n1 NAME Einsender\n0 TRLR\n`
  );

describe("import: malformed input", () => {
  test("empty file", async () => {
    const { report, snapshot } = await importBytes(new Uint8Array());
    expect(report.counts).toEqual(EMPTY_COUNTS);
    expect(report.homePersonId).toBeNull();
    expect(report.rawVersion).toBeNull();
    expect(snapshot.persons.size).toBe(0);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text.startsWith("0 HEAD\n1 GEDC\n2 VERS 7.0\n")).toBe(true);
    expect(text.endsWith("0 TRLR\n")).toBe(true);
  });

  test("header only, and garbage", async () => {
    const headOnly = await importText(HEADER);
    expect(headOnly.report.counts).toEqual(EMPTY_COUNTS);
    expect(headOnly.snapshot.meta.has("gedcom_header")).toBe(true);
    const garbage = await importText(
      "this is not\na GEDCOM file\n\u0000\u0001"
    );
    expect(garbage.report.counts).toEqual(EMPTY_COUNTS);
    expect(garbage.report.warnings.length).toBeGreaterThan(0);
  });

  test("missing TRLR and a truncated last record", async () => {
    const { report, snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 NAME Anna /Meier/\n1 BIRT\n2 DATE 1 JAN 1800\n0 @I2@ INDI\n1 NAME Unvoll`
    );
    expect(report.counts.persons).toBe(2);
    expect(lookups(snapshot).names("@I2@")[0]?.given).toBe("Unvoll");
  });

  test("dangling pointers are reported and kept verbatim", async () => {
    const { report, snapshot } = await importText(
      `${HEADER}0 @I1@ INDI
1 NAME Anna /Meier/
1 BIRT
2 DATE 1800
2 _SHAR @I97@
3 ROLE Witness
2 SOUR @S99@
3 PAGE 1
1 FAMC @F99@
1 FAMS @F98@
1 NOTE @N99@
1 OBJE @O99@
1 SOUR @S99@
0 @F1@ FAM
1 HUSB @I96@
1 WIFE @I1@
1 CHIL @I95@
0 @S1@ SOUR
1 TITL Buch
1 REPO @R99@
0 TRLR
`
    );
    expect(report.counts).toMatchObject({
      citations: 0,
      families: 1,
      notes: 0,
      persons: 1,
      sources: 1,
    });
    const messages = report.warnings.map((warning) => warning.message);
    for (const xref of [
      "@I97@",
      "@S99@",
      "@F99@",
      "@F98@",
      "@N99@",
      "@O99@",
      "@I96@",
      "@I95@",
      "@R99@",
    ]) {
      expect(messages.some((message) => message.includes(xref))).toBe(true);
    }
    const tree = lookups(snapshot);
    expect(
      tree.person("@I1@").extensions?.map((node) => [node.tag, node.pointer])
    ).toEqual([
      ["NOTE", "@N99@"],
      ["OBJE", "@O99@"],
      ["SOUR", "@S99@"],
      ["FAMC", "@F99@"],
      ["FAMS", "@F98@"],
    ]);
    expect(tree.partners("@F1@")).toEqual(["2:@I1@"]);
    expect(
      tree.family("@F1@").extensions?.map((node) => [node.tag, node.pointer])
    ).toEqual([
      ["HUSB", "@I96@"],
      ["CHIL", "@I95@"],
    ]);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    for (const line of [
      "2 _SHAR @I97@\n3 ROLE Witness",
      "2 SOUR @S99@\n3 PAGE 1",
      "1 FAMC @F99@",
      "1 HUSB @I96@",
      "1 REPO @R99@",
    ]) {
      expect(text).toContain(line);
    }
  });

  test("one-sided family links are imported exactly once", async () => {
    const { report, snapshot } = await importText(
      `${HEADER}0 @I1@ INDI
1 NAME Vater /A/
1 SEX M
0 @I2@ INDI
1 NAME Mutter /A/
1 SEX F
1 FAMS @F1@
0 @I3@ INDI
1 NAME Kind /Eins/
1 FAMC @F1@
0 @I4@ INDI
1 NAME Kind /Zwei/
0 @I5@ INDI
1 NAME Kind /Drei/
1 FAMC @F1@
1 FAMC @F1@
0 @I6@ INDI
1 NAME Sich /Selbst/
1 FAMC @F2@
1 FAMS @F2@
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @I4@
1 CHIL @I5@
1 CHIL @I5@
0 @F2@ FAM
1 HUSB @I6@
1 CHIL @I6@
0 TRLR
`
    );
    const tree = lookups(snapshot);
    expect(tree.partners("@F1@")).toEqual(["1:@I1@", "2:@I2@"]);
    expect(tree.children("@F1@").map((row) => row.child)).toEqual([
      "@I4@",
      "@I5@",
      "@I3@",
    ]);
    expect(tree.partners("@F2@")).toEqual(["1:@I6@"]);
    expect(tree.children("@F2@").map((row) => row.child)).toEqual(["@I6@"]);
    expect(snapshot.familiesByChild.get(tree.person("@I5@").id)).toHaveLength(
      1
    );
    const messages = report.warnings.map((warning) => warning.message);
    expect(
      messages.filter((message) => message.includes("linked"))
    ).toHaveLength(2);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(
      "1 HUSB @I1@\n1 WIFE @I2@\n1 CHIL @I4@\n1 CHIL @I5@\n1 CHIL @I3@\n"
    );
    expect(withoutUids(text)).toContain(
      "0 @I4@ INDI\n1 NAME Kind /Zwei/\n2 GIVN Kind\n2 SURN Zwei\n1 FAMC @F1@\n"
    );
    const second = await importBytes(encode(text));
    expect(second.report.warnings).toEqual([]);
    const again = exportGedcom(second.snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(again.text).toBe(text);
  });

  test("same-sex couples fill the free slot", async () => {
    const { snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 SEX M\n0 @I2@ INDI\n1 SEX M\n0 @I3@ INDI\n1 SEX F\n0 @I4@ INDI\n1 SEX F\n0 @F1@ FAM\n1 HUSB @I1@\n1 HUSB @I2@\n0 @F2@ FAM\n1 WIFE @I3@\n1 WIFE @I4@\n0 TRLR\n`
    );
    const tree = lookups(snapshot);
    expect(tree.partners("@F1@")).toEqual(["1:@I1@", "2:@I2@"]);
    expect(tree.partners("@F2@")).toEqual(["1:@I4@", "2:@I3@"]);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain("0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n");
    expect(text).toContain("0 @F2@ FAM\n1 HUSB @I4@\n1 WIFE @I3@\n");
  });

  test("of two notes or pictures with one id, pointers go to the first and the other is kept", async () => {
    const { report, snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 NOTE @N1@\n1 OBJE @O1@\n0 @N1@ NOTE Erste Notiz\n0 @N1@ NOTE Zweite Notiz\n0 @O1@ OBJE\n1 FILE erstes.jpg\n0 @O1@ OBJE\n1 FILE zweites.jpg\n0 TRLR\n`
    );
    expect(report.warnings.map((warning) => warning.message)).toEqual([
      "Record id @N1@ is used twice; pointers go to the first",
      "Record id @O1@ is used twice; pointers go to the first",
    ]);
    expect([...snapshot.notes.values()].map((note) => note.body)).toEqual([
      "Erste Notiz",
    ]);
    expect(
      [...snapshot.media.values()].map((item) => item.originalName)
    ).toEqual(["erstes.jpg"]);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain("NOTE Erste Notiz");
    expect(text).toContain("NOTE Zweite Notiz");
    expect(text).toContain("1 FILE erstes.jpg");
    expect(text).toContain("1 FILE zweites.jpg");
    const again = await importText(text);
    expect([...again.snapshot.notes.values()].map((note) => note.body)).toEqual(
      ["Erste Notiz"]
    );
  });

  test("duplicate record ids and records without an id", async () => {
    const { report, snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 NAME Erste /A/\n0 @I1@ INDI\n1 NAME Zweite /A/\n0 INDI\n1 NAME Ohne /Id/\n0 @F1@ FAM\n1 WIFE @I1@\n0 TRLR\n`
    );
    expect(report.counts.persons).toBe(3);
    expect(
      report.warnings.some((warning) => warning.message.includes("used twice"))
    ).toBe(true);
    const [partner] = [...snapshot.partnersByFamily.values()].flat();
    const names = snapshot.namesByPerson.get(partner?.personId ?? "");
    expect(names?.[0]?.given).toBe("Erste");
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    const xrefs = records
      .filter((record) => record.tag === "INDI")
      .map((record) => record.xref);
    expect(new Set(xrefs).size).toBe(3);
  });

  test("a home person who was deleted gives way to the one of the file", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const first = await importGedcom({ store }, withSubmitter("@U1@"));
    await store.write((tx) => {
      tx.setMeta("home_person_id", first.homePersonId ?? "");
      deletePerson(tx, first.homePersonId ?? "");
    });
    const second = await importGedcom({ store }, withSubmitter("@U2@"));
    const snapshot = await store.snapshot();
    expect(snapshot.meta.get("home_person_id")).toBe(second.homePersonId ?? "");
  });

  test("a second import appends and keeps earlier extra records", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const first = await importGedcom({ store }, withSubmitter("@U1@"));
    const second = await importGedcom({ store }, withSubmitter("@U2@"));
    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(2);
    expect(extraRecordsOf(snapshot).map((record) => record.xref)).toEqual([
      "@U1@",
      "@U2@",
    ]);
    expect(snapshot.meta.get("home_person_id")).toBe(first.homePersonId ?? "");
    expect(second.homePersonId).not.toBe(first.homePersonId);
  });

  test("the whole import is one atomic batch plus the search index", async () => {
    const adapter = createBunSqliteTestAdapter();
    const store = await openTreeStore(adapter);
    const before = adapter.batchCount();
    await importGedcom({ store }, encode(generateGedcom(50, 20)));
    expect(adapter.batchCount() - before).toBe(2);
    const hits = await store.search("Schäfer");
    expect(hits.length).toBeGreaterThan(0);
  });
});

describe("import: performance", () => {
  test("5,000 persons and 2,000 families import in well under 5 s", async () => {
    const PERSONS = 5000;
    const FAMILIES = 2000;
    const BUDGET_MS = 5000;
    const bytes = encode(generateGedcom(PERSONS, FAMILIES));
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const started = performance.now();
    const report = await importGedcom({ store }, bytes);
    const elapsed = performance.now() - started;
    expect(report.warnings).toEqual([]);
    expect(report.counts).toMatchObject({
      events: PERSONS * 3 + FAMILIES,
      families: FAMILIES,
      notes: PERSONS,
      persons: PERSONS,
      sources: 20,
    });
    expect(elapsed).toBeLessThan(BUDGET_MS);
    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(PERSONS);
    const children = [...snapshot.childrenByFamily.values()].flat();
    expect(children).toHaveLength(PERSONS - FAMILIES * 2);
    const exportStarted = performance.now();
    const exported = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(performance.now() - exportStarted).toBeLessThan(BUDGET_MS);
    expect(exported.warnings).toEqual([]);
    expect(
      exported.records.filter((record) => record.tag === "INDI")
    ).toHaveLength(PERSONS);
  });
});
