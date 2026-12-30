/* oxlint-disable unicorn/text-encoding-identifier-case -- GEDCOM spells the character set "UTF-8" */
import { describe, expect, test } from "bun:test";

import { unzipSync } from "fflate";

import { createDemoTree } from "../../demo";
import { importMedia } from "../../media/service";
import { mediaItems } from "../../schema";
import {
  addCitation,
  addEvent,
  addFamily,
  addNote,
  addPerson,
  addPlace,
  addSource,
  linkMedia,
  updatePerson,
} from "../../store/commands";
import { META_KEYS } from "../../store/meta-keys";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  exportGedcom,
  exportGedzip,
  findChild,
  findChildren,
  importGedcom,
  importGedzip,
  parseGedcomText,
  pathValue,
} from "../index.ts";
import type { GedcomNode, GedcomVersion } from "../index.ts";
import { FAMILY_HISTORIAN_GED } from "./fixtures/family-historian.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import {
  describeTree,
  encode,
  fixedNow,
  importBytes,
  importText,
  lookups,
  tagsOf,
} from "./helpers.ts";

const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];

const pointersOf = (records: readonly GedcomNode[]): Set<string> => {
  const pointers = new Set<string>();
  const pending = [...records];
  for (let current = pending.pop(); current; current = pending.pop()) {
    if (current.pointer !== undefined) {
      pointers.add(current.pointer);
    }
    pending.push(...current.children);
  }
  return pointers;
};

const xrefList = (records: readonly GedcomNode[]): string[] =>
  records.map((record) => record.xref).filter((xref) => xref !== undefined);

const PLACE_XREF = /^@L\d+@$/u;
const STAMP_TAGS = new Set(["CHAN", "CREA", "_CREA", "UID", "_UID"]);

describe("export: header", () => {
  test("5.5.1 header, submitter and trailer", async () => {
    const { snapshot } = await importText(GEDCOM_SEVEN_GED);
    const { records, text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    const parsed = parseGedcomText(text);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.version).toBe("5.5.1");
    const [head] = parsed.records;
    expect(head && pathValue(head, "GEDC", "VERS")).toBe("5.5.1");
    expect(head && pathValue(head, "GEDC", "FORM")).toBe("LINEAGE-LINKED");
    expect(head && pathValue(head, "CHAR")).toBe("UTF-8");
    expect(head && pathValue(head, "SOUR")).toBe("Urahn");
    expect(head && pathValue(head, "SOUR", "NAME")).toBe("Urahn");
    expect(head && pathValue(head, "DATE")).toBe("2 JAN 2026");
    expect(head && pathValue(head, "DATE", "TIME")).toBe("03:04:05");
    const submitter = head && findChild(head, "SUBM")?.pointer;
    expect(submitter).toBe("@SUBM1@");
    expect(
      parsed.records.some(
        (record) => record.tag === "SUBM" && record.xref === submitter
      )
    ).toBe(true);
    expect(records.at(-1)?.tag).toBe("TRLR");
    expect(text.startsWith("0 HEAD\n")).toBe(true);
    expect(text.endsWith("0 TRLR\n")).toBe(true);
  });

  test.each([
    ["Family Historian", FAMILY_HISTORIAN_GED],
    ["Family Tree Maker", FAMILY_TREE_MAKER_GED],
    ["GEDCOM 7.0", GEDCOM_SEVEN_GED],
  ])("7.0 SCHMA declares every extension tag: %s", async (_name, fixture) => {
    const { snapshot } = await importText(fixture);
    const { records, text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    const parsed = parseGedcomText(text);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.version).toBe("7.0");
    const [head, ...body] = records;
    expect(head && pathValue(head, "GEDC", "VERS")).toBe("7.0");
    expect(head && findChild(head, "CHAR")).toBeUndefined();
    const schema = head && findChild(head, "SCHMA");
    const declared = new Map(
      (schema ? findChildren(schema, "TAG") : []).map((tag) => {
        const [name = "", uri = ""] = (tag.value ?? "").split(" ");
        return [name, uri] as const;
      })
    );
    const headerExtras = (head?.children ?? []).filter(
      (child) => child.tag !== "SCHMA"
    );
    const used = [...tagsOf([...body, ...headerExtras])].filter((tag) =>
      tag.startsWith("_")
    );
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((tag) => !declared.has(tag))).toEqual([]);
    expect([...declared.keys()].toSorted()).toEqual(used.toSorted());
    for (const uri of declared.values()) {
      expect(uri).toMatch(/^https?:\/\/\S+$/u);
    }
  });

  test("7.0 keeps the URIs an imported SCHMA declared", async () => {
    const { snapshot } = await importText(GEDCOM_SEVEN_GED);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain("2 TAG _GOV https://genealogy.net/GEDCOM/ext/_GOV");
    expect(text).toContain(
      "2 TAG _WAPPEN https://example.org/gedcom/ext/_WAPPEN"
    );
    expect(text).toContain("2 TAG _FREL https://urahn.app/gedcom/ext/_FREL");
  });

  test("sourceSystem option names the writing system", async () => {
    const { snapshot } = await importText(GEDCOM_SEVEN_GED);
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      sourceSystem: "UrahnTest",
      version: "7.0",
    });
    expect(records[0] && pathValue(records[0], "SOUR")).toBe("UrahnTest");
  });
});

describe("export: dialects", () => {
  test("5.5.1 uses _SHAR/_SHAN, legacy tags and godparent ASSO", async () => {
    const { snapshot } = await importText(GEDCOM_SEVEN_GED);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain("2 _SHAR @I4@\n3 ROLE Godparent\n");
    expect(text).toContain("2 _SHAN Hans Müller, Schmied\n3 ROLE Witness\n");
    expect(text).toContain("1 ASSO @I4@\n2 RELA Godparent\n");
    expect(text).toContain("1 _NO NATU\n2 DATE FROM 1730 TO 1760\n");
    expect(text).toContain("1 _UID 5a1b3c5d-7e9f-4a1b-8c3d-5e7f9a1b3c5d\n");
    expect(text).toContain("1 _EXID 9XYZ-123\n");
    expect(text).toContain("2 _CROP\n3 TOP 50\n");
    expect(text).toContain("1 SEX U\n1 _SEX X\n");
    expect(text).toContain("2 TYPE immigrant\n");
    expect(text).toContain("2 TYPE Ordensname\n");
    expect(text).toContain("1 NOTE @N1@\n");
    expect(text).toContain("0 @N1@ NOTE Die Familie von Brandt");
    expect(text).toContain(
      "2 DATE INT @#DJULIAN@ 4 MAR 1700 (4. März 1699/1700 alten Stils)\n"
    );
    expect(text).toContain("2 _FREL Adopted\n2 _MREL Natural\n");
    expect(text).not.toContain("SNOTE");
    expect(text).not.toContain(" ASSO @VOID@");
  });

  test("7.0 uses ASSO/ROLE, NO, SNOTE and enumerations", async () => {
    const { snapshot } = await importText(FAMILY_HISTORIAN_GED);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain("2 ASSO @I5@\n3 ROLE GODP\n");
    expect(text).toContain(
      "2 ASSO @VOID@\n3 PHRASE Maria Elisabeth Vogel\n3 ROLE GODP\n"
    );
    expect(text).toContain(
      "2 ASSO @I6@\n3 ROLE OFFICIATOR\n3 NOTE Pfarrer zu Lindenthal\n"
    );
    expect(text).toContain(
      "2 ASSO @VOID@\n3 PHRASE Christoph Schäfer\n3 ROLE WITN\n4 PHRASE Trauzeuge\n"
    );
    expect(text).toContain("1 UID 3F2504E0-4F89-11D3-9A0C-0305E82C3301\n");
    expect(text).toContain("2 _RUFNAME Georg\n");
    expect(text).toContain("2 TYPE AKA\n");
    expect(text).toContain("1 RESN PRIVACY\n");
    expect(text).toContain("1 SNOTE @N1@\n");
    expect(text).toContain("0 @N1@ SNOTE Die Familie Lindner");
    expect(text).toContain(
      "2 DATE JULIAN 4 MAR 1700\n3 PHRASE JULIAN 4 MAR 1699/00\n"
    );
    expect(text).toContain("2 DATE 1700\n3 PHRASE laut Grabstein\n");
    expect(text).toContain("2 DATE\n3 PHRASE Ostern 1871\n");
    expect(text).toContain("1 FAMC @F2@\n2 PEDI ADOPTED\n");
    expect(text).toContain(
      "2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland\n3 MAP\n4 LATI N51.05\n4 LONG E12.8\n3 EXID LINTHAJO61KB\n4 TYPE https://gov.genealogy.net/\n3 _LOC @L4@\n"
    );
    expect(text).not.toContain("_SHAR");
    expect(text).not.toContain("1 ASSO ");
    expect(text).not.toContain("CONC");
  });

  test("a shared note is written once and referenced n times", async () => {
    const { snapshot } = await importText(GEDCOM_SEVEN_GED);
    for (const version of VERSIONS) {
      const { records } = exportGedcom(snapshot, { now: fixedNow, version });
      const noteRecords = records.filter((record) => record.xref === "@N1@");
      expect(noteRecords).toHaveLength(1);
      const pending = [...records];
      let references = 0;
      for (let current = pending.pop(); current; current = pending.pop()) {
        references += current.pointer === "@N1@" ? 1 : 0;
        pending.push(...current.children);
      }
      expect(references).toBe(3);
    }
  });
});

describe("export: record ids", () => {
  test.each(VERSIONS)("imported xrefs are stable (%s)", async (version) => {
    const first = await importText(FAMILY_HISTORIAN_GED);
    const original = parseGedcomText(FAMILY_HISTORIAN_GED);
    const { records } = exportGedcom(first.snapshot, {
      now: fixedNow,
      version,
    });
    const exported = xrefList(records);
    expect(new Set(exported).size).toBe(exported.length);
    // Places had no records in the file; theirs are new.
    expect(
      exported.filter((xref) => !PLACE_XREF.test(xref)).toSorted()
    ).toEqual(xrefList(original.records).toSorted());
    expect(exported.filter((xref) => PLACE_XREF.test(xref))).toHaveLength(
      first.snapshot.places.size
    );
    const known = new Set([...exported, "@VOID@"]);
    expect(
      [...pointersOf(records)].filter((pointer) => !known.has(pointer))
    ).toEqual([]);
  });

  test("records without an xref get generated, unique ids", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await createDemoTree(store);
    const snapshot = await store.snapshot();
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "7.0",
    });
    const exported = xrefList(records);
    expect(new Set(exported).size).toBe(exported.length);
    expect(exported.filter((xref) => /^@I\d+@$/u.test(xref))).toHaveLength(
      snapshot.persons.size
    );
    expect(exported.filter((xref) => /^@F\d+@$/u.test(xref))).toHaveLength(
      snapshot.families.size
    );
    expect(exported).toContain("@I1@");
    expect(exported).toContain("@S1@");
    // `@VOID@` stands for a witness known by name only (GEDCOM 7).
    const known = new Set([...exported, "@VOID@"]);
    expect(
      [...pointersOf(records)].filter((pointer) => !known.has(pointer))
    ).toEqual([]);
  });

  test("colliding xrefs of two imports are made unique", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await importGedcom({ store }, encode(FAMILY_TREE_MAKER_GED));
    await importGedcom({ store }, encode(FAMILY_TREE_MAKER_GED));
    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(12);
    const { records } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    const persons = records.filter((record) => record.tag === "INDI");
    const exported = xrefList(persons);
    expect(exported).toHaveLength(12);
    expect(new Set(exported).size).toBe(12);
    expect(exported.slice(0, 6)).toEqual([
      "@I1@",
      "@I2@",
      "@I3@",
      "@I4@",
      "@I5@",
      "@I6@",
    ]);
  });
});

describe("export: a tree created in Urahn", () => {
  test.each(VERSIONS)(
    "the demo tree survives a GEDCOM %s cycle",
    async (version) => {
      const store = await openTreeStore(createBunSqliteTestAdapter());
      await createDemoTree(store);
      const snapshot = await store.snapshot();
      const exported = exportGedcom(snapshot, { now: fixedNow, version });
      expect(parseGedcomText(exported.text).warnings).toEqual([]);
      const second = await importBytes(exported.bytes);
      expect(second.report.warnings).toEqual([]);
      expect(second.report.preservedTags).toEqual({});
      expect(second.snapshot.persons.size).toBe(snapshot.persons.size);
      expect(second.snapshot.families.size).toBe(snapshot.families.size);
      expect(second.snapshot.events.size).toBe(snapshot.events.size);
      expect(second.snapshot.citations.size).toBe(snapshot.citations.size);
      expect(second.snapshot.sources.size).toBe(snapshot.sources.size);
      expect(second.snapshot.repositories.size).toBe(
        snapshot.repositories.size
      );
      expect(second.snapshot.notes.size).toBe(snapshot.notes.size);
      const participantCount = (tree: typeof snapshot): number =>
        [...tree.participantsByEvent.values()].flat().length;
      expect(participantCount(second.snapshot)).toBe(
        participantCount(snapshot)
      );
      const living = (tree: typeof snapshot): (boolean | null)[] =>
        [...tree.persons.values()].map((person) => person.isLiving);
      expect(living(second.snapshot)).toEqual(living(snapshot));
      const again = exportGedcom(second.snapshot, { now: fixedNow, version });
      expect(again.text).toBe(exported.text);
    }
  );
});

/** Events created in Urahn have no original tag before the first export. */
const withoutTags = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (key, entry: unknown) =>
      key === "gedcomTag" ? undefined : entry
    )
  );

describe("export: columns only Urahn fills", () => {
  test("survive a GEDZIP cycle in both versions", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const files = createMemoryMediaStore();
    const letter = await importMedia(
      { files, store },
      { bytes: Uint8Array.from([9, 8, 7]), name: "brief.png", title: "Brief" }
    );
    await store.write((tx) => {
      const place = addPlace(tx, { name: "Lindenau" });
      const anna = addPerson(tx, {
        isLiving: true,
        name: { given: "Anna", language: "de", surname: "Meier" },
        sex: "F",
      });
      const karl = addPerson(tx, {
        isLiving: false,
        name: { given: "Karl", surname: "Meier" },
        sex: "M",
      });
      const source = addSource(tx, { title: "Briefe", type: "letter" });
      const birth = addEvent(tx, {
        description: "Hausgeburt bei Nacht",
        isPrimary: true,
        participants: [
          {
            age: "40y",
            personId: karl,
            role: "informant",
            roleDetail: "Vater",
          },
          { personId: null, personPhrase: "Frau Schulze", role: "midwife" },
        ],
        placeId: place,
        principalId: anna,
        type: "birth",
      });
      addCitation(tx, {
        page: "Bl. 2",
        sourceId: source,
        targets: [{ id: birth, kind: "event" }],
        transcription: "Liebe Anna",
        transcriptionStatus: "verified",
        url: "https://example.org/brief",
      });
      tx.update(mediaItems, letter.mediaId, {
        description: "Brief von 1900",
        transcription: "Liebe Anna, heute schreibe ich Dir",
        transcriptionStatus: "ai_draft",
      });
      linkMedia(
        tx,
        letter.mediaId,
        { id: source, kind: "source" },
        {
          caption: "Seite 1",
        }
      );
      addFamily(tx, {
        partner1Id: karl,
        partner2Id: anna,
        type: "civil_union",
      });
      tx.setMeta(META_KEYS.homePersonId, karl);
      addNote(tx, { id: anna, kind: "person" }, "Notiz zu Anna");
    });
    const snapshot = await store.snapshot();
    for (const version of VERSIONS) {
      const zip = await exportGedzip({
        files,
        options: { now: fixedNow, version },
        snapshot,
      });
      const target = await openTreeStore(createBunSqliteTestAdapter());
      const report = await importGedzip(
        { files: createMemoryMediaStore(), store: target },
        zip
      );
      expect(report.warnings).toEqual([]);
      const copy = await target.snapshot();
      expect(withoutTags(describeTree(copy, new Set()))).toEqual(
        withoutTags(describeTree(snapshot, new Set()))
      );
    }
  });
});

describe("export: excludeLiving", () => {
  const PRIVACY_GED = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
1 _HOME @I2@
0 @I1@ INDI
1 NAME Karl /Alt/
1 BIRT
2 DATE 1900
2 _SHAR @I2@
3 ROLE Witness
2 _SHAR @I3@
3 ROLE Godparent
1 DEAT
2 DATE 1980
1 ASSO @I2@
2 RELA Nachbar
1 FAMS @F1@
0 @I2@ INDI
1 NAME Lena /Lebend/
1 OCCU Geheimberuf
1 NOTE Private Notiz über Lena
1 FAMC @F1@
0 @I3@ INDI
1 NAME Paul /Privat/
1 RESN confidential
1 BIRT
2 DATE 1950
1 FAMC @F1@
0 @I4@ INDI
1 NAME Otto /Offen/
1 DEAT Y
1 FAMC @F1@
0 @I5@ INDI
1 NAME Nina /Nachgeboren/
1 BIRT
2 DATE 1960
1 FAMC @F1@
0 @I6@ INDI
1 NAME Ulla /Undatiert/
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I3@
1 CHIL @I2@
1 CHIL @I3@
1 CHIL @I4@
1 CHIL @I5@
1 CHIL @I6@
1 MARR
2 DATE 1925
2 _SHAR @I2@
3 ROLE Witness
0 TRLR
`;

  const setup = async () => {
    const imported = await importText(PRIVACY_GED);
    const tree = lookups(imported.snapshot);
    await imported.store.write((tx) => {
      updatePerson(tx, tree.person("@I2@").id, { isLiving: true });
    });
    return await imported.store.snapshot();
  };

  test.each(VERSIONS)(
    "drops living and private persons and every link to them (%s)",
    async (version) => {
      const snapshot = await setup();
      const full = exportGedcom(snapshot, { now: fixedNow, version });
      expect(full.text).toContain("Lebend");
      expect(full.text).toContain("1 _LIVING Y");
      const { records, text } = exportGedcom(snapshot, {
        excludeLiving: true,
        now: fixedNow,
        version,
      });
      expect(text).not.toContain("@I2@");
      expect(text).not.toContain("@I3@");
      expect(text).not.toContain("Lebend");
      expect(text).not.toContain("Privat");
      // No death on record and young enough to be alive: born 1960, or
      // undated with a father born in 1900.
      expect(text).not.toContain("Nachgeboren");
      expect(text).not.toContain("Undatiert");
      expect(text).not.toContain("Geheimberuf");
      expect(text).not.toContain("_HOME");
      expect(
        records.filter((record) => record.tag === "INDI").map((r) => r.xref)
      ).toEqual(["@I1@", "@I4@"]);
      const family = records.find((record) => record.tag === "FAM");
      expect(
        family?.children
          .filter((child) => !STAMP_TAGS.has(child.tag))
          .map((child) => [child.tag, child.pointer])
      ).toEqual([
        ["HUSB", "@I1@"],
        ["CHIL", "@I4@"],
        ["MARR", undefined],
      ]);
      const known = new Set(xrefList(records));
      expect(
        [...pointersOf(records)].filter((pointer) => !known.has(pointer))
      ).toEqual([]);
      const reimported = await importBytes(encode(text));
      expect(reimported.report.warnings).toEqual([]);
      expect(reimported.snapshot.persons.size).toBe(2);
    }
  );

  const LEFT_OUT_GED = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Karl /Alt/
1 DEAT Y
2 SOUR @S1@
3 PAGE S. 3
1 OBJE @O1@
0 @I2@ INDI
1 NAME Lena /Lebend/
1 RESN confidential
1 NOTE @N1@
1 OBJE @O2@
1 FAMS @F1@
0 @I3@ INDI
1 NAME Paul /Privat/
1 RESN confidential
1 FAMS @F1@
1 FAMS @F2@
0 @I4@ INDI
1 NAME Mia /Verstorben/
1 DEAT Y
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I3@
1 WIFE @I2@
1 MARR
2 DATE 5 JUN 2010
2 PLAC Geheimstadt
2 SOUR @S2@
3 PAGE Nr. 7
1 NOTE Kennengelernt im Urlaub
0 @F2@ FAM
1 HUSB @I3@
1 CHIL @I4@
1 MARR
2 DATE 1 MAY 2001
0 @S1@ SOUR
1 TITL Sterbebuch
0 @S2@ SOUR
1 TITL Heiratsurkunde Lena Lebend
0 @S3@ SOUR
1 TITL Unbenutztes Adressbuch
0 @N1@ NOTE Notiz nur für Lena
0 @O1@ OBJE
1 FILE karl.jpg
2 FORM jpg
0 @O2@ OBJE
1 FILE lena.jpg
2 FORM jpg
0 @O3@ OBJE
1 FILE haus.jpg
2 FORM jpg
0 TRLR
`;

  test.each(VERSIONS)(
    "leaves out what only the left-out people use (%s)",
    async (version) => {
      const { snapshot } = await importText(LEFT_OUT_GED);
      const { media, records, text } = exportGedcom(snapshot, {
        excludeLiving: true,
        now: fixedNow,
        version,
      });
      for (const secret of [
        "2010",
        "2001",
        "Geheimstadt",
        "Urlaub",
        "Heiratsurkunde",
        "Notiz nur",
        "lena.jpg",
      ]) {
        expect(text).not.toContain(secret);
      }
      expect(text).toContain("Sterbebuch");
      // Nobody uses these, so they are not a left-out person's.
      expect(text).toContain("Unbenutztes Adressbuch");
      expect(media.map((item) => item.originalName)).toEqual([
        "karl.jpg",
        "haus.jpg",
      ]);
      // The family of a person who is in the file stays, without its facts.
      const families = records.filter((record) => record.tag === "FAM");
      expect(families.map((family) => family.xref)).toEqual(["@F2@"]);
      expect(
        families[0]?.children
          .filter((child) => !STAMP_TAGS.has(child.tag))
          .map((child) => [child.tag, child.pointer])
      ).toEqual([["CHIL", "@I4@"]]);
      const known = new Set(xrefList(records));
      expect(
        [...pointersOf(records)].filter((pointer) => !known.has(pointer))
      ).toEqual([]);
    }
  );

  const MARKED_GED = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Karl /Wolf/
1 BIRT
2 DATE 1890
1 ADOP
2 DATE 1893
2 PLAC Waisenhaus
2 RESN confidential
2 SOUR @S1@
1 OCCU Schmied
2 RESN locked
1 DEAT
2 DATE 1970
1 OBJE @O1@
1 OBJE @O2@
1 OBJE @O3@
1 FAMS @F1@
0 @I2@ INDI
1 NAME Emma /Wolf/
1 DEAT Y
1 FAMS @F1@
0 @I3@ INDI
1 NAME Lena /Wolf/
1 BIRT
2 DATE 1990
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE 1920
2 RESN PRIVACY
0 @S1@ SOUR
1 TITL Jugendamtsakte
0 @S2@ SOUR
1 TITL Sterbebuch Karl Wolf
0 @O1@ OBJE
1 FILE a.jpg
2 TITL Karl mit Enkelin LENA Wolf, 1995
0 @O2@ OBJE
1 FILE b.jpg
2 TITL Karl Wolf und Lena
1 RESN confidential
0 @O3@ OBJE
1 FILE c.jpg
2 TITL Lena im Garten
0 TRLR
`;

  test.each(VERSIONS)(
    "leaves out what is marked as confidential, of the dead too (%s)",
    async (version) => {
      const { snapshot } = await importText(MARKED_GED);
      const options = { now: fixedNow, version };
      const { tellingTitles, text } = exportGedcom(snapshot, {
        ...options,
        excludeLiving: true,
      });
      for (const secret of [
        "1893",
        "Waisenhaus",
        "Jugendamtsakte",
        "1920",
        "_STAT",
        "b.jpg",
      ]) {
        expect(text).not.toContain(secret);
      }
      expect(text).toContain("Schmied");
      expect(text).toContain("Sterbebuch");
      // Who is meant by a given name alone, nobody can tell.
      expect(tellingTitles).toEqual(["Karl mit Enkelin LENA Wolf, 1995"]);

      const full = exportGedcom(snapshot, options);
      expect(full.text).toContain("Waisenhaus");
      expect(full.text).toContain("b.jpg");
      expect(full.tellingTitles).toEqual([]);
    }
  );

  const FOREIGN_GED = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
1 SUBM @U1@
0 @U1@ SUBM
1 NAME Frieda Forscherin
0 @U2@ SUBM
1 NAME Lenas Cousine
0 @I1@ INDI
1 NAME Karl /Alt/
1 DEAT Y
1 SUBM @U1@
1 SEX M
2 SOUR @S1@
1 _FOTO @O1@
1 _GROUP @G1@
0 @I2@ INDI
1 NAME Lena /Lebend/
2 OBJE @O2@
1 RESN confidential
1 SUBM @U1@
1 SUBM @U2@
1 SEX F
2 SOUR @S2@
1 OBJE @O3@
1 _LIST @L7@
0 @S1@ SOUR
1 TITL Sterbebuch
1 REPO @R1@
0 @S2@ SOUR
1 TITL Geburtsurkunde der Tochter
1 REPO @R2@
0 @R1@ REPO
1 NAME Stadtarchiv
0 @R2@ REPO
1 NAME Bei Tante Erna
1 PHON 030 1234
0 @O1@ OBJE
1 FILE https://example.org/karl.jpg
0 @O2@ OBJE
1 FILE strand.jpg
0 @O3@ OBJE
1 FILE https://example.org/lena.jpg
0 @T1@ _TASK
1 _WHAT Lena anrufen
1 _PERS @I2@
2 _FOLDER @X1@
0 @X1@ _FOLDER
1 _NAME Nur wegen Lena
0 @T2@ _TASK
1 _WHAT Grab suchen
1 _PERS @I1@
0 @T3@ _TASK
1 _WHAT Gruppe um Lena
1 _GROUP @G1@
0 @G1@ _GROUP
1 _PERS @I1@
1 _PERS @I2@
0 @L7@ _LIST
1 _NAME Geschenke für Lena
0 @L7@ _LIST
1 _NAME Lena, Adressen
0 TRLR
`;

  test.each(VERSIONS)(
    "leaves out what other programs keep about the left-out people (%s)",
    async (version) => {
      const { snapshot } = await importText(FOREIGN_GED);
      const { records, text } = exportGedcom(snapshot, {
        excludeLiving: true,
        now: fixedNow,
        version,
      });
      for (const secret of [
        "Lena",
        "Geburtsurkunde",
        "Tante Erna",
        "030 1234",
        "strand.jpg",
      ]) {
        expect(text).not.toContain(secret);
      }
      for (const kept of [
        "Frieda Forscherin",
        "Sterbebuch",
        "Stadtarchiv",
        "karl.jpg",
        "Grab suchen",
      ]) {
        expect(text).toContain(kept);
      }
      const known = new Set(xrefList(records));
      expect(
        [...pointersOf(records)].filter((pointer) => !known.has(pointer))
      ).toEqual([]);
      const full = exportGedcom(snapshot, { now: fixedNow, version }).text;
      expect(full).toContain("Lena anrufen");
    }
  );

  test("a GEDZIP leaves out the pictures of the left-out people", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const files = createMemoryMediaStore();
    const pictureOf = async (
      name: string,
      isPrivate: boolean
    ): Promise<string> => {
      const { mediaId, sha256 } = await importMedia(
        { files, store },
        { bytes: encode(name), name }
      );
      await store.write((tx) => {
        const id = addPerson(tx, { isLiving: false, isPrivate });
        linkMedia(tx, mediaId, { id, kind: "person" });
      });
      return sha256;
    };
    const shown = await pictureOf("offen.jpg", false);
    const hidden = await pictureOf("privat.jpg", true);
    const zip = await exportGedzip({
      files,
      options: { excludeLiving: true },
      snapshot: await store.snapshot(),
    });
    const names = Object.keys(unzipSync(zip)).join(" ");
    expect(names).toContain(shown);
    expect(names).not.toContain(hidden);
  });
});
