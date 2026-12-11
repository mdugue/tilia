import { describe, expect, test } from "bun:test";

import type { MediaDerivativeAdapter } from "../../ports";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import { exportGedcom, importGedcom } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import {
  describeTree,
  encode,
  extraRecordsOf,
  fixedNow,
  importBytes,
  importText,
  lookups,
  xrefsOf,
} from "./helpers.ts";

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";
const HEADER_7 = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";
const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];

/** Import, export to both versions, re-import: the tree must not change. */
const expectStable = async (text: string): Promise<void> => {
  const first = await importText(text);
  for (const version of VERSIONS) {
    const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
    const second = await importBytes(exported.bytes);
    expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
      describeTree(first.snapshot)
    );
    const again = exportGedcom(second.snapshot, { now: fixedNow, version });
    expect(again.text).toBe(exported.text);
  }
};

describe("import dialects: persons and names", () => {
  const PERSONS = `${HEADER}0 @I1@ INDI
1 NAME Johann _Georg_ Friedrich /Meier/
1 _MARNM Anna /Schulze/
1 _AKA Hansi Meier
1 SEX Male
1 RESN confidential, locked
0 @I2@ INDI
1 NAME Maria /von Hagen/
2 SPFX von
2 _RUFNAME Mia
2 TYPE Spitzname
2 FONE Maria fon Hagen
3 TYPE phonetic
1 SEX W
1 _LIVING Y
0 @I3@ INDI
1 NAME /Nurnachname/
1 SEX X
1 RESN locked
1 _LIVING N
0 @I4@ INDI
1 NAME Nur Vorname
0 TRLR
`;

  test("call name markers, name variants, sex and privacy", async () => {
    const { snapshot } = await importText(PERSONS);
    const tree = lookups(snapshot);
    expect(
      tree
        .names("@I1@")
        .map((name) => [name.type, name.given, name.callName, name.surname])
    ).toEqual([
      ["birth", "Johann Georg Friedrich", "Georg", "Meier"],
      ["married", "Anna", null, "Schulze"],
      ["aka", "Hansi Meier", null, null],
    ]);
    expect(tree.person("@I1@")).toMatchObject({
      extensions: [{ tag: "RESN", value: "CONFIDENTIAL, LOCKED" }],
      isPrivate: true,
      sex: "M",
    });
    expect(tree.names("@I2@")[0]).toMatchObject({
      callName: "Mia",
      extensions: [{ tag: "TYPE", value: "Spitzname" }],
      forms: [
        {
          given: "Maria fon Hagen",
          language: null,
          method: "phonetic",
          origin: "phonetic",
        },
      ],
      given: "Maria",
      surname: "Hagen",
      surnamePrefix: "von",
      type: "other",
    });
    expect(tree.person("@I2@")).toMatchObject({ isLiving: true, sex: "F" });
    expect(tree.person("@I3@")).toMatchObject({
      extensions: [{ tag: "RESN", value: "LOCKED" }],
      isLiving: false,
      isPrivate: false,
      sex: "X",
    });
    expect(tree.names("@I3@")[0]).toMatchObject({
      given: null,
      surname: "Nurnachname",
    });
    expect(tree.names("@I4@")[0]).toMatchObject({
      given: "Nur Vorname",
      surname: null,
    });
  });

  test("dialect-specific output per version", async () => {
    const { snapshot } = await importText(PERSONS);
    const legacy = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(legacy.text).toContain("1 RESN confidential, locked\n");
    expect(legacy.text).toContain("2 TYPE Spitzname\n");
    expect(legacy.text).toContain("2 FONE Maria fon Hagen\n3 TYPE phonetic\n");
    expect(legacy.text).toContain("1 NAME Maria /von Hagen/\n");
    expect(legacy.text).toContain("1 _LIVING Y\n");
    expect(legacy.text).toContain("1 NAME /Nurnachname/\n2 SURN Nurnachname\n");
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain("1 RESN CONFIDENTIAL, LOCKED\n");
    expect(modern.text).toContain("2 TYPE OTHER\n3 PHRASE Spitzname\n");
    expect(modern.text).toContain("2 _FONE Maria fon Hagen\n3 TYPE phonetic\n");
    expect(modern.text).toContain(
      "2 TAG _FONE https://urahn.app/gedcom/ext/_FONE"
    );
    expect(modern.text).toContain("1 SEX X\n");
    expect(modern.text).toContain("2 TYPE AKA\n");
  });

  test("round trip", async () => {
    await expectStable(PERSONS);
  });
});

describe("import dialects: events", () => {
  const EVENTS = `${HEADER}0 @I1@ INDI
1 NAME Kind /Meier/
1 BIRT Y
1 BIRT
2 DATE 1 JAN 1800
2 TYPE Hausgeburt
2 _PRIM Y
2 TIME 03:00
1 CHR
2 DATE 3 JAN 1800
2 PLAC Kirche, Dorf
3 NOTE Ortsnotiz
1 BAPM
2 DATE 5 JAN 1800
1 ASSO @I2@
2 RELA Taufpate
2 NOTE aus dem Kirchenbuch
1 ASSO @I3@
2 RELA Godmother
1 ASSO @I3@
2 RELA Nachbarin
1 GRAD
2 TYPE Dr. phil.
2 DATE 1825
1 RETI
2 DATE 1860
1 _DEG Magister
2 DATE 1823
1 _NOEVENT Kein Ereignis
1 FACT Linkshänder
2 TYPE Besonderheit
1 EVEN
2 TYPE Wehrdienst
2 DATE 1820
2 AGE 20y
1 NATI deutsch
1 RELI ev.-luth.
1 EDUC Lateinschule
1 CENS
2 DATE 1840
2 ADDR
3 ADR1 Dorfstraße 4
3 CITY Dorf
0 @I2@ INDI
1 NAME Pate /Eins/
0 @I3@ INDI
1 NAME Patin /Zwei/
0 TRLR
`;

  test("event tags, labels, primaries and attached godparents", async () => {
    const { report, snapshot } = await importText(EVENTS);
    const tree = lookups(snapshot);
    const events = tree.eventsOf("@I1@");
    expect(
      events.map((event) => [
        event.gedcomTag,
        event.type,
        event.customLabel,
        event.value,
        event.isPrimary,
      ])
    ).toEqual([
      ["BIRT", "birth", null, null, false],
      ["BIRT", "birth", null, null, true],
      ["CHR", "baptism", null, null, true],
      ["BAPM", "baptism", null, null, false],
      ["GRAD", "graduation", null, null, true],
      ["RETI", "retirement", null, null, true],
      ["_DEG", "custom", "_DEG", "Magister", true],
      ["FACT", "custom", "Besonderheit", "Linkshänder", false],
      ["EVEN", "military", "Wehrdienst", null, true],
      ["NATI", "nationality", null, "deutsch", true],
      ["RELI", "religion", null, "ev.-luth.", true],
      ["EDUC", "education", null, "Lateinschule", true],
      ["CENS", "census", null, null, true],
    ]);
    // A plain TYPE on a standard event is its description ("Art").
    expect(events[1]?.description).toBe("Hausgeburt");
    expect(events[1]?.extensions).toEqual([{ tag: "TIME", value: "03:00" }]);
    expect(events[2]?.extensions).toEqual([
      {
        children: [{ tag: "NOTE", value: "Ortsnotiz" }],
        shell: true,
        tag: "PLAC",
      },
    ]);
    expect(events[2] && tree.participants(events[2])).toEqual([
      {
        person: "@I1@",
        personPhrase: null,
        role: "principal",
        roleDetail: null,
      },
      {
        person: "@I2@",
        personPhrase: null,
        role: "godparent",
        roleDetail: "Taufpate",
      },
      {
        person: "@I3@",
        personPhrase: null,
        role: "godparent",
        roleDetail: "Godmother",
      },
    ]);
    expect(
      snapshot.participantsByEvent
        .get(events[2]?.id ?? "")
        ?.map((row) => row.note)
    ).toEqual([null, "aus dem Kirchenbuch", null]);
    expect(events.at(-1)).toMatchObject({ address: "Dorfstraße 4, Dorf" });
    const military = events.find((event) => event.type === "military");
    expect(snapshot.participantsByEvent.get(military?.id ?? "")?.[0]?.age).toBe(
      "20y"
    );
    expect(tree.person("@I1@").extensions).toEqual([
      { tag: "_NOEVENT", value: "Kein Ereignis" },
    ]);
    // An ASSO that is no godparent of the baptism is a tie of its own.
    expect(
      snapshot.associationsByPerson.get(tree.person("@I1@").id)
    ).toMatchObject([
      {
        associateId: tree.person("@I3@").id,
        extensions: null,
        role: "neighbor",
        roleDetail: "Nachbarin",
      },
    ]);
    expect(report.preservedTags).toMatchObject({ _NOEVENT: 1, TIME: 1 });
  });

  test("output keeps original tags and flags", async () => {
    const { snapshot } = await importText(EVENTS);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain(
      "1 BIRT Y\n1 BIRT\n2 TYPE Hausgeburt\n2 DATE 1 JAN 1800\n2 _PRIM Y\n"
    );
    expect(text).toContain("1 GRAD\n2 TYPE Dr. phil.\n2 DATE 1825\n");
    expect(text).toContain("1 RETI\n2 DATE 1860\n");
    expect(text).toContain("1 _DEG Magister\n2 DATE 1823\n");
    expect(text).toContain("1 FACT Linkshänder\n2 TYPE Besonderheit\n");
    expect(text).toContain(
      "1 EVEN\n2 TYPE Wehrdienst\n2 DATE 1820\n2 AGE 20y\n"
    );
    expect(text).toContain(
      "2 ADDR Dorfstraße 4, Dorf\n3 ADR1 Dorfstraße 4\n3 CITY Dorf\n"
    );
    expect(text).toContain("2 _SHAR @I2@\n3 ROLE Taufpate\n3 NOTE aus dem");
    expect(text).toContain("1 ASSO @I2@\n2 RELA Godparent\n");
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain(
      "2 ASSO @I2@\n3 ROLE GODP\n4 PHRASE Taufpate\n3 NOTE aus dem"
    );
    expect(text).toContain("1 ASSO @I3@\n2 RELA Nachbarin\n");
    expect(modern.text).toContain(
      "1 ASSO @I3@\n2 ROLE NGHBR\n3 PHRASE Nachbarin\n"
    );
  });

  test("round trip", async () => {
    await expectStable(EVENTS);
  });

  const GODPARENTS = `${HEADER}0 @I1@ INDI
1 NAME Kind /Probe/
1 CHR
2 DATE 10 APR 1851
2 _GODP Otto Beispiel
2 _GODP Erna Muster
1 RESI
2 ADDR Hauptstraße 1, 12345 Musterstadt
3 ADR1 Hauptstraße 1
3 POST 12345
3 CITY Musterstadt
3 CTRY Deutschland
`;

  test("godparents by name join the baptism, address parts are not counted", async () => {
    const { report, snapshot } = await importText(GODPARENTS);
    const tree = lookups(snapshot);
    const baptism = [...snapshot.events.values()].find(
      (event) => event.type === "baptism"
    );
    expect(baptism && tree.participants(baptism)).toEqual([
      {
        person: "@I1@",
        personPhrase: null,
        role: "principal",
        roleDetail: null,
      },
      {
        person: null,
        personPhrase: "Otto Beispiel",
        role: "godparent",
        roleDetail: null,
      },
      {
        person: null,
        personPhrase: "Erna Muster",
        role: "godparent",
        roleDetail: null,
      },
    ]);
    // The parts the address line already says are kept without a count;
    // the country it leaves out is named.
    expect(report.preservedTags).toEqual({ CTRY: 1 });
  });

  test("a description is written as TYPE only where GEDCOM allows one", async () => {
    const long =
      "Starb nach langer Krankheit im Kreiskrankenhaus, beigesetzt auf dem alten Friedhof neben seiner Frau";
    const { snapshot } = await importText(`${HEADER}0 @I1@ INDI
1 NAME Kind /Probe/
1 RESI
2 NOTE Bei den Eltern
3 _DESC Y
2 TYPE Mietwohnung
1 DEAT
2 NOTE ${long}
3 _DESC Y
`);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    // A kept TYPE stays the only one; a long text stays a note.
    expect(text.match(/2 TYPE /gu)).toHaveLength(1);
    expect(text).toContain("2 TYPE Mietwohnung\n");
    expect(text).toContain(`2 NOTE ${long}\n3 _DESC Y`);
  });

  test("a negated event keeps its description as a note", async () => {
    const { snapshot } = await importText(`${HEADER_7}0 @I1@ INDI
1 NAME Kind /Probe/
1 NO BAPM
2 NOTE laut Pfarrer
3 _DESC Y
`);
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain("1 NO BAPM\n2 NOTE laut Pfarrer\n");
    expect(text).not.toContain("2 TYPE laut Pfarrer");
  });

  test("address parts count as shown only word for word", async () => {
    const { report } = await importText(`${HEADER}0 @I1@ INDI
1 NAME Kind /Probe/
1 RESI
2 ADDR Dessauer Str. 4, Musterstadt
3 CITY Musterstadt
3 CTRY De
`);
    expect(report.preservedTags).toEqual({ CTRY: 1 });
  });

  test("godparents by name and address parts make the round trip", async () => {
    await expectStable(GODPARENTS);
  });
});

describe("import dialects: families, sources and records", () => {
  const RECORDS = `${HEADER}0 @I1@ INDI
1 NAME Pflegekind /A/
1 FAMC @F1@
2 PEDI foster
1 FAMC @F2@
2 PEDI sealing
1 SOUR Mündliche Auskunft der Tante
2 NOTE vage
1 SOUR
2 TEXT ohne Quellenangabe
0 @I2@ INDI
1 NAME Partner /B/
1 SEX M
0 @I3@ INDI
1 NAME Partnerin /C/
1 SEX F
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
1 _STAT Partners
1 ENGA
2 DATE 1900
1 EVEN
2 TYPE Verlobung
2 DATE 1899
1 NCHI 1
0 @F2@ FAM
1 CHIL @I1@
2 _FREL Guardian
2 _MREL Unknown
1 MARC
2 DATE 1890
0 @S1@ SOUR
1 ABBR Nur Kürzel
1 REPO
2 CALN ohne Archiv
0 _TODO
1 DESC Kirchenbuch Lindenthal bestellen
1 STAT in progress
0 @T9@ _TODO
1 DESC Mit Anhang
1 _FILE scan.pdf
0 @L1@ _LOC
1 NAME Lindenthal
0 TRLR
`;

  test("relations, family types, inline citations and kept records", async () => {
    const { snapshot } = await importText(RECORDS);
    const tree = lookups(snapshot);
    expect(tree.children("@F1@")).toEqual([
      { child: "@I1@", extensions: null, relations: ["foster", "foster"] },
    ]);
    expect(tree.children("@F2@")).toEqual([
      {
        child: "@I1@",
        extensions: [
          {
            children: [{ tag: "PEDI", value: "sealing" }],
            pointer: "@F2@",
            shell: true,
            tag: "FAMC",
          },
        ],
        relations: ["guardian", "unknown"],
      },
    ]);
    // "Partners" is no type of Urahn's own: it reads as not married and
    // stays as the other program's hint, so it is written back unchanged.
    expect(tree.family("@F1@").type).toBe("unmarried");
    expect(tree.family("@F1@").extensions).toEqual([
      { read: true, tag: "_STAT", value: "Partners" },
      { tag: "NCHI", value: "1" },
    ]);
    expect(
      tree
        .familyEvents("@F1@")
        .map((event) => [event.type, event.gedcomTag, event.isPrimary])
    ).toEqual([
      ["engagement", "ENGA", true],
      ["engagement", "EVEN", false],
    ]);
    expect(tree.familyEvents("@F2@")[0]).toMatchObject({
      customLabel: "MARC",
      type: "custom",
    });
    const titles = [...snapshot.sources.values()].map((source) => source.title);
    expect(titles.toSorted()).toEqual([
      "Mündliche Auskunft der Tante",
      "Nur Kürzel",
      "Unbekannte Quelle",
    ]);
    const unknown = [...snapshot.citations.values()].find(
      (citation) => citation.transcription === "ohne Quellenangabe"
    );
    expect(unknown).toBeDefined();
    expect(tree.source("@S1@")).toMatchObject({
      callNumber: null,
      extensions: [
        {
          children: [{ tag: "CALN", value: "ohne Archiv" }],
          tag: "REPO",
        },
      ],
    });
    expect(extraRecordsOf(snapshot).map((record) => record.tag)).toEqual([
      "_TODO",
      "_TODO",
    ]);
    expect(
      [...snapshot.places.values()].map((place) => [
        place.gedcomXref,
        place.name,
      ])
    ).toEqual([["@L1@", "Lindenthal"]]);
  });

  test("round trip", async () => {
    await expectStable(RECORDS);
  });
});

describe("import dialects: GEDCOM 7 details", () => {
  const SEVEN = `${HEADER_7}0 @I1@ INDI
1 NAME Anna /Meier/
1 BIRT
2 DATE
3 PHRASE um Lichtmess
2 SDATE 2 FEB 1800
1 DEAT
2 DATE BEF 1870
3 PHRASE vor dem Krieg
1 CREA
2 DATE 1 JAN 2020
1 FAMC @F1@
2 PEDI OTHER
3 PHRASE Mündel
1 NO MARR
1 ASSO @VOID@
2 PHRASE Unbekannter Freund
2 ROLE FRIEND
0 @F1@ FAM
1 CHIL @I1@
2 PHRASE das einzige Kind
1 CHIL @VOID@
0 TRLR
`;

  test("phrases, sort dates and unmapped enumerations", async () => {
    const { snapshot } = await importText(SEVEN);
    const tree = lookups(snapshot);
    const [birth, death, noMarriage] = tree.eventsOf("@I1@");
    expect(birth).toMatchObject({
      dateValue: "(um Lichtmess)",
      extensions: [{ tag: "SDATE", value: "2 FEB 1800" }],
    });
    expect(death?.dateValue).toBe("BEF 1870 (vor dem Krieg)");
    expect(noMarriage).toMatchObject({
      gedcomTag: "MARR",
      isNegated: true,
      type: "marriage",
    });
    expect(tree.children("@F1@")[0]?.relations).toEqual([
      "biological",
      "biological",
    ]);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain("2 DATE (um Lichtmess)\n2 _SDATE 2 FEB 1800\n");
    expect(text).toContain("2 DATE BEF 1870\n3 _PHRASE vor dem Krieg\n");
    expect(text).toContain("1 _CREA\n2 DATE 1 JAN 2020\n");
    expect(text).toContain("2 PEDI OTHER\n3 _PHRASE Mündel\n");
    expect(text).toContain("1 _NO MARR\n");
  });

  test("round trip", async () => {
    await expectStable(SEVEN);
  });
});

describe("import dialects: media with file content", () => {
  const MEDIA = `${HEADER}0 @I1@ INDI
1 NAME Anna /Meier/
1 OBJE
2 FILE Bilder/anna.jpg
3 FORM jpg
2 TITL Anna als Kind
2 _PRIM Y
1 OBJE @O1@
2 _AREA {40,50,240,300}
0 @I2@ INDI
1 NAME Berta /Meier/
1 OBJE
2 FILE Bilder/anna.jpg
3 FORM jpg
2 TITL Anna als Kind
1 OBJE
2 FILE Bilder/fehlt.jpg
2 TITL Nicht vorhanden
0 @O1@ OBJE
1 FILE ./Bilder/Gruppe.JPG
2 FORM jpeg
3 TYPE photo
2 TITL Gruppenbild
1 _UID ABCDEF
0 TRLR
`;
  const derivatives: MediaDerivativeAdapter = {
    thumbnail: async () =>
      await Promise.resolve({ dataUrl: "data:,x", height: 500, width: 400 }),
  };
  const mediaFiles = new Map([
    ["bilder/Anna.jpg", Uint8Array.from([1, 2, 3])],
    ["Bilder/gruppe.jpg", Uint8Array.from([4, 5, 6, 7])],
  ]);

  test("inline objects, shared files, _PRIM and _AREA", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const files = createMemoryMediaStore();
    const report = await importGedcom(
      { derivatives, files, store },
      encode(MEDIA),
      { mediaFiles }
    );
    const snapshot = await store.snapshot();
    const tree = lookups(snapshot);
    expect(report.counts.media).toBe(3);
    expect(report.missingMediaFiles).toBe(1);
    expect(report.warnings).toEqual([]);
    const anna = [...snapshot.media.values()].find(
      (item) => item.title === "Anna als Kind"
    );
    const group = [...snapshot.media.values()].find(
      (item) => item.gedcomXref === "@O1@"
    );
    expect(anna).toMatchObject({ gedcomXref: null, originalName: "anna.jpg" });
    expect(group).toMatchObject({
      extensions: [
        {
          children: [
            { children: [{ tag: "TYPE", value: "photo" }], tag: "FORM" },
          ],
          tag: "FILE",
        },
      ],
      originalName: "Gruppe.JPG",
      title: "Gruppenbild",
      uid: "ABCDEF",
    });
    const missing = [...snapshot.media.values()].find(
      (item) => item.title === "Nicht vorhanden"
    );
    const person = tree.person("@I1@");
    expect(person.primaryMediaId).toBe(anna?.id ?? "");
    const links = snapshot.mediaLinksByTarget.get(`person:${person.id}`);
    expect(links?.map((link) => link.mediaId)).toEqual([
      anna?.id ?? "",
      group?.id ?? "",
    ]);
    expect(links?.[1]).toMatchObject({
      cropRect: { height: 0.5, width: 0.5, x: 0.1, y: 0.1 },
      extensions: [{ tag: "_AREA", value: "{40,50,240,300}" }],
    });
    const second = tree.person("@I2@");
    expect(
      snapshot.mediaLinksByTarget
        .get(`person:${second.id}`)
        ?.map((link) => link.mediaId)
    ).toEqual([anna?.id ?? "", missing?.id ?? ""]);
    expect(missing).toMatchObject({
      originalName: "Bilder/fehlt.jpg",
      sha256: "",
    });
    expect(second.extensions).toBeNull();
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).toContain("2 _PRIM Y\n");
    expect(text).toContain(
      "2 _CROP\n3 TOP 50\n3 LEFT 40\n3 HEIGHT 250\n3 WIDTH 200\n2 _AREA {40,50,240,300}\n"
    );
    expect(text).toContain("3 TYPE photo\n");
    expect(text).toContain(
      "0 @O3@ OBJE\n1 FILE Bilder/fehlt.jpg\n2 FORM jpg\n2 TITL Nicht vorhanden\n"
    );
  });

  test("the marked picture leads, in the project and in the file", async () => {
    const marked = MEDIA.replace(
      "1 OBJE\n2 FILE Bilder/anna.jpg\n3 FORM jpg\n2 TITL Anna als Kind\n2 _PRIM Y\n1 OBJE @O1@\n2 _AREA {40,50,240,300}\n",
      "1 OBJE\n2 FILE Bilder/anna.jpg\n3 FORM jpg\n2 TITL Anna als Kind\n1 OBJE @O1@\n2 _PRIM Y\n"
    );
    expect(marked).not.toBe(MEDIA);
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await importGedcom(
      { derivatives, files: createMemoryMediaStore(), store },
      encode(marked),
      { mediaFiles }
    );
    const snapshot = await store.snapshot();
    const person = lookups(snapshot).person("@I1@");
    const titles = (
      snapshot.mediaLinksByTarget.get(`person:${person.id}`) ?? []
    ).map((link) => snapshot.media.get(link.mediaId)?.title);
    expect(titles).toEqual(["Gruppenbild", "Anna als Kind"]);
    expect(snapshot.media.get(person.primaryMediaId ?? "")?.title).toBe(
      "Gruppenbild"
    );
    const { text } = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(text).toContain("1 OBJE @O1@\n2 _PRIM Y\n1 OBJE @");
  });
});
