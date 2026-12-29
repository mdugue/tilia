import { describe, expect, test } from "bun:test";

import type { PersonName } from "../../snapshot/types";
import { addPerson } from "../../store/commands";
import type { NameInput } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { exportGedcom, pathValue } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import { AHNENBLATT_GED } from "./fixtures/ahnenblatt.ts";
import { FAMILY_HISTORIAN_GED } from "./fixtures/family-historian.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import { GRAMPS_GED } from "./fixtures/gramps.ts";
import { WEBTREES_GED } from "./fixtures/webtrees.ts";
import {
  describeTree,
  fixedNow,
  importBytes,
  importText,
  tagsOf,
  withoutUids,
  xrefsOf,
} from "./helpers.ts";

const FIXTURES: [string, string][] = [
  ["Family Historian 5.5.1", FAMILY_HISTORIAN_GED],
  ["Family Tree Maker 5.5.1", FAMILY_TREE_MAKER_GED],
  ["GEDCOM 7.0", GEDCOM_SEVEN_GED],
  ["Ahnenblatt 5.5.1", AHNENBLATT_GED],
  ["Gramps 5.5.1", GRAMPS_GED],
  ["webtrees 5.5.1", WEBTREES_GED],
];
const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];
const CASES = FIXTURES.flatMap(([name, text]) =>
  VERSIONS.map((version): [string, GedcomVersion, string] => [
    name,
    version,
    text,
  ])
);

/** A detour through 5.5.1 adds the submitter record that version requires. */
const withoutSubmitterStub = (text: string): string =>
  text
    .replace("1 SUBM @SUBM1@\n", "")
    .replace("0 @SUBM1@ SUBM\n1 NAME Urahn\n", "");

describe("GEDCOM round trip", () => {
  test.each(CASES)(
    "%s -> %s: re-import yields the same tree",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const second = await importBytes(exported.bytes);
      expect(second.report.version).toBe(version);
      expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
        describeTree(first.snapshot)
      );
    }
  );

  test.each(CASES)(
    "%s -> %s: export is a fixed point after one cycle",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const second = await importBytes(exported.bytes);
      const again = exportGedcom(second.snapshot, { now: fixedNow, version });
      expect(again.text).toBe(exported.text);
      expect(again.bytes).toEqual(exported.bytes);
    }
  );

  test.each(CASES)(
    "%s -> %s: every preserved extension tag is written back",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const written = tagsOf(exported.records);
      const preserved = Object.keys(first.report.preservedTags);
      expect(preserved.length).toBeGreaterThan(0);
      const missing = preserved.filter(
        (tag) => !(written.has(tag) || written.has(`_${tag}`))
      );
      expect(missing).toEqual([]);
    }
  );

  test.each(FIXTURES)(
    "%s: a cycle through the other version keeps all mapped data",
    async (_name, text) => {
      const first = await importText(text);
      const home = first.report.version;
      const other: GedcomVersion = home === "7.0" ? "5.5.1" : "7.0";
      const there = exportGedcom(first.snapshot, {
        now: fixedNow,
        version: other,
      });
      const second = await importBytes(there.bytes);
      const back = exportGedcom(second.snapshot, {
        now: fixedNow,
        version: home,
      });
      const third = await importBytes(back.bytes);
      expect(third.report.version).toBe(home);
      expect(describeTree(third.snapshot, xrefsOf(first.snapshot))).toEqual(
        describeTree(first.snapshot)
      );
      const direct = exportGedcom(first.snapshot, {
        now: fixedNow,
        version: home,
      });
      const comparable =
        home === "7.0" ? withoutSubmitterStub(back.text) : back.text;
      expect(comparable).toBe(direct.text);
    }
  );
});

const partsOf = ({ given, prefix, suffix, surname }: PersonName) => ({
  given,
  prefix,
  suffix,
  surname,
});

const NAMES: NameInput[] = [
  { given: "Anna/Anne", surname: "Müller" },
  { given: "Hans", surname: "Müller/Meier" },
  { prefix: "Dr.", surname: "Müller" },
  { given: "Imre", prefix: "Dr.", surname: "Nagy", surnameFirst: true },
  { suffix: "jun." },
];

describe("names entered in Urahn come back as they were", () => {
  test.each(
    NAMES.flatMap((name) =>
      VERSIONS.map((version): [NameInput, GedcomVersion] => [name, version])
    )
  )("%j (%s)", async (name, version) => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) => {
      addPerson(tx, { name });
    });
    const before = await store.snapshot();
    const exported = exportGedcom(before, { now: fixedNow, version });
    const { snapshot } = await importBytes(exported.bytes);
    expect([...snapshot.names.values()].map(partsOf)).toEqual(
      [...before.names.values()].map(partsOf)
    );
  });
});

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";

const objectTitled = (title: string): string =>
  `1 OBJE\n2 FILE foto.jpg\n2 FORM jpg\n2 TITL ${title}\n`;

const pictureRecord = (id: string, title: string, rest = ""): string =>
  `0 @${id}@ OBJE\n1 FILE a.jpg\n2 FORM jpg\n3 TYPE photo\n2 TITL ${title}\n1 NOTE Atelier Schmidt\n${rest}`;

const scan = (id: string, uid: string): string =>
  pictureRecord(id, "Scan", `1 _UID ${uid}\n`);

const personCiting = (id: number, answer: string): string =>
  `0 @I${id}@ INDI\n1 SOUR @S1@\n2 PAGE 7\n${answer}`;

describe("details a file may carry", () => {
  test("a date in words stays the date of a picture and a name", async () => {
    const first = await importText(
      `${HEADER}0 @I1@ INDI\n1 NAME Karl /Alt/\n2 _DATE (nach der Taufe)\n1 OBJE @O1@\n0 @O1@ OBJE\n1 FILE a.jpg\n1 _DATE (im Sommer 1950)\n0 TRLR\n`
    );
    const { bytes } = exportGedcom(first.snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    const { report, snapshot } = await importBytes(bytes);
    expect([...snapshot.media.values()][0]?.dateValue).toBe("(im Sommer 1950)");
    expect([...snapshot.names.values()][0]?.dateValue).toBe("(nach der Taufe)");
    expect(report.preservedTags).toEqual({});
  });

  test("a sex is read with a source below it, an unknown one is kept", async () => {
    const lines = [
      "1 SEX F\n2 SOUR @S1@\n3 PAGE 7\n",
      "1 SEX N\n",
      "1 RESN privacy\n1 RESN locked\n",
    ];
    const { snapshot } = await importText(
      `${HEADER}${lines.map((line, index) => `0 @I${index + 1}@ INDI\n${line}`).join("")}0 @S1@ SOUR\n1 TITL Buch\n0 TRLR\n`
    );
    const persons = [...snapshot.persons.values()].toSorted((a, b) =>
      a.id.localeCompare(b.id)
    );
    expect(persons.map((person) => person.sex)).toEqual(["F", "U", "U"]);
    expect(persons[2]?.isPrivate).toBe(true);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(lines[0] ?? "");
    expect(text).toContain(lines[1] ?? "");
  });

  test("what stands below a title or an age is kept", async () => {
    const participant =
      "2 _SHAN Berta\n3 ROLE Midwife\n3 _AGE 40\n4 NOTE geschätzt\n";
    const file = "1 FILE a.jpg\n2 FORM jpg\n2 TITL Foto\n3 _TONE sepia\n";
    const { snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 BIRT\n2 DATE 1900\n${participant}0 @O1@ OBJE\n${file}0 TRLR\n`
    );
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(participant);
    expect(text).toContain(file);
  });

  test("a picture named twice keeps its second title at that use", async () => {
    const { snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n${objectTitled("Hochzeit")}0 @I2@ INDI\n${objectTitled("Hochzeit")}0 @I3@ INDI\n${objectTitled("Anna als Braut")}0 TRLR\n`
    );
    expect([...snapshot.media.values()].map((item) => item.title)).toEqual([
      "Hochzeit",
    ]);
    const captions = [...snapshot.mediaLinksByMedia.values()]
      .flat()
      .map((link) => link.caption);
    expect(captions).toEqual([null, null, "Anna als Braut"]);
  });

  test("a second record of the same picture adds what the first did not say", async () => {
    const first = await importText(
      `${HEADER}0 @I1@ INDI\n1 OBJE @O1@\n0 @I2@ INDI\n1 OBJE @O2@\n${pictureRecord("O1", "Hochzeit")}${pictureRecord("O2", "Anna als Braut", "1 NOTE Rückseite beschriftet\n1 _DATE 1920\n")}0 TRLR\n`
    );
    expect(first.report.warnings).toEqual([]);
    const [item, ...others] = first.snapshot.media.values();
    expect(others).toEqual([]);
    expect(item).toMatchObject({
      dateValue: "1920",
      description: "Atelier Schmidt",
      title: "Hochzeit",
    });
    expect([...first.snapshot.notes.values()].map(({ body }) => body)).toEqual([
      "Rückseite beschriftet",
    ]);
    const { bytes, text } = exportGedcom(first.snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(
      "2 FORM jpg\n3 TYPE photo\n2 TITL Hochzeit\n2 TITL Anna als Braut\n"
    );
    const second = await importBytes(bytes);
    expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
      describeTree(first.snapshot)
    );
  });

  test.each(VERSIONS)(
    "two pictures without their files are two, whatever they are called (%s)",
    async (version) => {
      const first = await importText(
        `${HEADER}0 @I1@ INDI\n1 OBJE @O1@\n0 @I2@ INDI\n1 OBJE @O2@\n${scan("O1", "A")}${scan("O2", "B")}${scan("O3", "B")}0 TRLR\n`
      );
      const uids = (snapshot: typeof first.snapshot) =>
        new Set([...snapshot.media.values()].map((item) => item.uid));
      expect(uids(first.snapshot)).toEqual(new Set(["A", "B"]));
      const { bytes } = exportGedcom(first.snapshot, {
        now: fixedNow,
        version,
      });
      const second = await importBytes(bytes);
      expect(uids(second.snapshot)).toEqual(new Set(["A", "B"]));
      expect(second.report.missingMediaFiles).toBe(2);
    }
  );

  test.each(VERSIONS)(
    "a second value of what a person has once is kept (%s)",
    async (version) => {
      const lines = [
        "1 NAME Anna /Alt/\n2 GIVN Anna\n2 SURN Alt\n2 TYPE BIRTH\n2 TYPE MAIDEN\n",
        "1 SEX F\n1 SEX M\n",
        "1 SEX U\n2 SOUR @S1@\n",
        "1 RESN locked\n1 RESN confidential\n",
      ];
      const { snapshot } = await importText(
        `${HEADER}${lines.map((line, index) => `0 @I${index + 1}@ INDI\n${line}`).join("")}0 @S1@ SOUR\n1 TITL Buch\n0 TRLR\n`
      );
      expect([...snapshot.names.values()][0]?.type).toBe("birth");
      const { text } = exportGedcom(snapshot, { now: fixedNow, version });
      const written = withoutUids(text).toUpperCase();
      for (const line of lines.slice(0, 3)) {
        expect(written).toContain(line.toUpperCase());
      }
      expect(written).toContain("1 RESN LOCKED, CONFIDENTIAL\n");
    }
  );

  test("what stands below the relation to a parent is kept", async () => {
    const child = "1 CHIL @I1@\n2 _FREL Adopted\n3 NOTE laut Taufbuch\n";
    const { snapshot } = await importText(
      `${HEADER}0 @I1@ INDI\n1 FAMC @F1@\n0 @F1@ FAM\n${child}0 TRLR\n`
    );
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    const [family] = snapshot.childrenByFamily.values();
    expect(family?.[0]?.relationToPartner1).toBe("adopted");
    expect(text).toContain(child);
  });

  test("a use without QUAY does not take the one of the next use", async () => {
    const { snapshot } = await importText(
      `${HEADER}${personCiting(1, "2 QUAY 2\n2 _INFO PRIMARY\n")}${personCiting(2, "")}${personCiting(3, "2 QUAY 1\n")}0 @S1@ SOUR\n1 TITL Buch\n0 TRLR\n`
    );
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    expect(
      records
        .filter((record) => record.tag === "INDI")
        .map((record) => pathValue(record, "SOUR", "QUAY"))
    ).toEqual(["2", undefined, "1"]);
  });
});
