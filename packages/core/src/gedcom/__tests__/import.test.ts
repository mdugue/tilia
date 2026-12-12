/* oxlint-disable unicorn/text-encoding-identifier-case -- GedcomEncoding uses the GEDCOM spelling "UTF-8" */
import { describe, expect, test } from "bun:test";

import { hasMediaFile } from "../../media/service";
import { referenceNumbersOf } from "../../snapshot/selectors";
import { pathValue } from "../index.ts";
import { parseStoredNode } from "../shared/meta.ts";
import { FAMILY_HISTORIAN_GED } from "./fixtures/family-historian.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import { extraRecordsOf, importText, lookups } from "./helpers.ts";

const LINDENTHAL = ["Lindenthal", "Amt Rochlitz", "Sachsen", "Deutschland"];

const familyHistorian = await importText(FAMILY_HISTORIAN_GED);
const familyTreeMaker = await importText(FAMILY_TREE_MAKER_GED);
const gedcomSeven = await importText(GEDCOM_SEVEN_GED);

describe("import: Family Historian 5.5.1", () => {
  const { report, snapshot } = familyHistorian;
  const tree = lookups(snapshot);

  test("report", () => {
    expect(report.version).toBe("5.5.1");
    expect(report.rawVersion).toBe("5.5.1");
    expect(report.encoding).toBe("UTF-8");
    expect(report.counts).toEqual({
      citations: 2,
      events: 23,
      families: 3,
      media: 1,
      notes: 8,
      persons: 9,
      places: 6,
      repositories: 1,
      sources: 1,
    });
    expect(report.homePersonId).toBe(tree.person("@I4@").id);
    expect(snapshot.meta.get("home_person_id")).toBe(tree.person("@I4@").id);
    expect(report.warnings).toEqual([]);
    expect(report.preservedTags).toMatchObject({
      _AREA: 1,
      _FLGS: 1,
      _PLAC: 1,
      _TYPE: 1,
    });
  });

  test("names, call names and name variants", () => {
    const [primary, alias] = tree.names("@I1@");
    expect(primary).toMatchObject({
      callName: "Georg",
      given: "Johann Georg Friedrich",
      isPrimary: true,
      surname: "Lindner",
      type: "birth",
    });
    expect(primary?.cologneSurname).toBeTruthy();
    expect(primary?.soundexGiven).toBeTruthy();
    expect(alias).toMatchObject({
      given: "Hans",
      isPrimary: false,
      surname: "Lindtner",
      type: "aka",
    });
    expect(snapshot.notesByTarget.get(`name:${alias?.id}`)?.[0]?.body).toBe(
      "Schreibweise im Steuerregister 1840"
    );
    expect(tree.names("@I4@")[0]).toMatchObject({
      callName: "Karl",
      given: "Karl August",
    });
    expect(tree.names("@I9@").map((name) => [name.type, name.surname])).toEqual(
      [
        ["birth", "Kunze"],
        ["married", "Kunze"],
      ]
    );
  });

  test("persons: sex, uid, privacy and the living heuristic", () => {
    expect(tree.person("@I1@")).toMatchObject({
      isLiving: false,
      isPrivate: false,
      sex: "M",
      uid: "3F2504E0-4F89-11D3-9A0C-0305E82C3301",
    });
    expect(tree.person("@I4@").isLiving).toBeNull();
    expect(tree.person("@I7@").isPrivate).toBe(true);
    expect(tree.person("@I9@").isLiving).toBe(false);
  });

  test("events and attributes of a person", () => {
    const events = tree.eventsOf("@I1@");
    expect(events.map((event) => [event.type, event.gedcomTag])).toEqual([
      ["birth", "BIRT"],
      ["baptism", "CHR"],
      ["occupation", "OCCU"],
      ["custom", "_ATTR"],
      ["residence", "RESI"],
      ["military", "EVEN"],
      ["death", "DEAT"],
      ["burial", "BURI"],
    ]);
    const [birth, , occupation, eyes, residence, military, death, burial] =
      events;
    expect(birth).toMatchObject({ dateValue: "14 MAR 1802", isPrimary: true });
    expect(tree.placePath(birth?.placeId ?? null)).toEqual(LINDENTHAL);
    expect(occupation).toMatchObject({
      dateValue: "FROM 1825 TO 1860",
      value: "Müllermeister",
    });
    expect(eyes).toMatchObject({ customLabel: "Augenfarbe", value: "blau" });
    expect(residence).toMatchObject({
      address: "Mühlgasse 3",
      dateValue: "ABT 1830",
      extensions: [
        {
          children: [
            { tag: "CITY", value: "Lindenthal" },
            { tag: "POST", value: "09306" },
          ],
          tag: "ADDR",
        },
      ],
    });
    expect(military).toMatchObject({
      agency: "Königlich Sächsische Armee",
      customLabel: "Militärdienst",
      dateValue: "BET 1821 AND 1823",
    });
    expect(death).toMatchObject({
      cause: "Altersschwäche",
      dateValue: "BET 1 JAN 1871 AND 31 MAR 1871",
    });
    expect(
      snapshot.participantsByEvent.get(death?.id ?? "")?.[0]
    ).toMatchObject({ age: "68y", role: "principal" });
    expect(burial?.dateValue).toBe("(Ostern 1871)");
    expect(tree.placePath(burial?.placeId ?? null)).toEqual([
      "Friedhof",
      ...LINDENTHAL,
    ]);
  });

  test("uncertain, Julian and interpreted dates", () => {
    const [birth, baptism, death] = tree.eventsOf("@I3@");
    expect(birth?.dateValue).toBe("JULIAN 4 MAR 1699/00");
    expect(baptism?.dateValue).toBe("1700 (laut Grabstein)");
    expect(death?.dateValue).toBe("AFT 1871");
    expect(tree.eventsOf("@I2@").map((event) => event.dateValue)).toEqual([
      "EST 1805",
      "BEF 1835",
    ]);
    expect(birth?.dateSortMin).toBeGreaterThan(0);
  });

  test("shared events: godparents, officiant and name-only witnesses", () => {
    const [, baptism] = tree.eventsOf("@I1@");
    expect(baptism && tree.participants(baptism)).toEqual([
      {
        person: "@I1@",
        personPhrase: null,
        role: "principal",
        roleDetail: null,
      },
      {
        person: "@I5@",
        personPhrase: null,
        role: "godparent",
        roleDetail: null,
      },
      {
        person: null,
        personPhrase: "Maria Elisabeth Vogel",
        role: "godparent",
        roleDetail: null,
      },
      {
        person: "@I6@",
        personPhrase: null,
        role: "officiant",
        roleDetail: null,
      },
    ]);
    const officiant = snapshot.participantsByEvent
      .get(baptism?.id ?? "")
      ?.find((row) => row.role === "officiant");
    expect(officiant?.note).toBe("Pfarrer zu Lindenthal");
    const [marriage] = tree.familyEvents("@F1@");
    expect(marriage && tree.participants(marriage)).toEqual([
      { person: "@I5@", personPhrase: null, role: "witness", roleDetail: null },
      {
        person: null,
        personPhrase: "Christoph Schäfer",
        role: "witness",
        roleDetail: "Trauzeuge",
      },
    ]);
  });

  test("families, slots and two marriages", () => {
    expect(tree.partners("@F1@")).toEqual(["1:@I1@", "2:@I2@"]);
    expect(tree.partners("@F2@")).toEqual(["1:@I1@", "2:@I3@"]);
    expect(tree.family("@F1@").type).toBe("marriage");
    expect(tree.family("@F2@").type).toBe("unmarried");
    expect(tree.family("@F3@").type).toBe("marriage");
    expect(
      tree.familyEvents("@F1@").map((event) => [event.type, event.dateValue])
    ).toEqual([
      ["marriage", "3 MAY 1827"],
      ["marriage_banns", "APR 1827"],
    ]);
    expect(snapshot.familiesByPartner.get(tree.person("@I1@").id)).toHaveLength(
      2
    );
  });

  test("adoption next to the birth family", () => {
    expect(tree.children("@F3@")).toEqual([
      {
        child: "@I7@",
        extensions: null,
        relations: ["biological", "biological"],
      },
    ]);
    expect(tree.children("@F2@")).toEqual([
      {
        child: "@I7@",
        extensions: [
          {
            children: [
              {
                tag: "NOTE",
                value: "Annahme an Kindes statt nach dem Tod der Eltern.",
              },
            ],
            pointer: "@F2@",
            shell: true,
            tag: "FAMC",
          },
        ],
        relations: ["adopted", "adopted"],
      },
    ]);
    const adoption = tree
      .eventsOf("@I7@")
      .find((event) => event.type === "adoption");
    expect(adoption?.extensions).toEqual([
      {
        children: [{ tag: "ADOP", value: "BOTH" }],
        pointer: "@F2@",
        read: true,
        tag: "FAMC",
      },
    ]);
  });

  test("place hierarchy with types, coordinates and GOV id", () => {
    const [birth] = tree.eventsOf("@I1@");
    const village = snapshot.places.get(birth?.placeId ?? "");
    expect(village).toMatchObject({
      govId: "LINTHAJO61KB",
      lat: 51.05,
      lng: 12.8,
      name: "Lindenthal",
      type: "village",
    });
    const types: string[] = [];
    let current = village;
    while (current) {
      types.push(current.type);
      current = snapshot.places.get(current.parentId ?? "");
    }
    expect(types).toEqual(["village", "county", "state", "country"]);
    const named = [...snapshot.places.values()].filter(
      (place) => place.name === "Lindenthal"
    );
    expect(named).toHaveLength(1);
  });

  test("source, repository and shared citations", () => {
    const source = tree.source("@S1@");
    const [repository] = snapshot.repositories.values();
    expect(source).toMatchObject({
      abbreviation: "KB Lindenthal",
      author: "Ev.-luth. Pfarramt Lindenthal",
      callNumber: "KB Lin 4",
      note: "Auf Mikrofilm eingesehen.",
      publication: "Unveröffentlichtes Manuskript",
      repositoryId: repository?.id,
      title: "Kirchenbuch Lindenthal 1800–1875",
      type: "church_book",
    });
    expect(source.extensions).toEqual([
      {
        children: [
          {
            children: [{ tag: "MEDI", value: "Manuscript" }],
            shell: true,
            tag: "CALN",
          },
        ],
        pointer: "@R1@",
        shell: true,
        tag: "REPO",
      },
      { tag: "_TYPE", value: "Kirchenbuch" },
    ]);
    expect(repository).toMatchObject({
      address: "Schongauerstraße 1\n04328 Leipzig",
      email: "poststelle-l@sta.smwk.sachsen.de",
      name: "Sächsisches Staatsarchiv Leipzig",
      phone: "+49 341 2555500",
      url: "https://www.staatsarchiv.sachsen.de",
    });
    const citations = [...snapshot.citations.values()];
    const baptismEntry = citations.find((row) => row.page?.startsWith("Tauf"));
    const links = snapshot.citationLinksByCitation.get(baptismEntry?.id ?? "");
    expect(baptismEntry).toMatchObject({ quality: 3, sourceId: source.id });
    expect(links?.map((link) => link.targetKind).toSorted()).toEqual([
      "event",
      "event",
      "name",
    ]);
    const marriageEntry = citations.find((row) => row.page?.startsWith("Trau"));
    expect(marriageEntry).toMatchObject({
      dateValue: "3 MAY 1827",
      note: "Eintrag schwer lesbar",
      transcription:
        "Johann Georg Friedrich Lindner, Müller allhier, und Jgfr. Anna Maria Schäferin",
    });
  });

  test("notes: inline and shared records", () => {
    const shared = [...snapshot.notes.values()].filter(
      (note) => note.gedcomXref === "@N1@"
    );
    expect(shared.map((note) => note.targetKind)).toEqual(["person", "person"]);
    expect(new Set(shared.map((note) => note.body))).toEqual(
      new Set([
        "Die Familie Lindner betrieb die Obermühle in Lindenthal über vier Generationen.\nQuelle: Mühlenchronik.",
      ])
    );
    const onDeath = [...snapshot.notes.values()].filter(
      (note) => note.gedcomXref === "@N2@"
    );
    expect(onDeath.map((note) => note.targetKind).toSorted()).toEqual([
      "event",
      "source",
    ]);
    expect(onDeath[0]?.extensions).toEqual([
      {
        children: [{ tag: "PAGE", value: "Sterbebuch 1871, S. 2" }],
        pointer: "@S1@",
        tag: "SOUR",
      },
    ]);
  });

  test("unknown structures are preserved where they belong", () => {
    expect(tree.person("@I1@").extensions).toEqual([
      {
        children: [{ tag: "__NOTABLE", value: "Notable" }],
        tag: "_FLGS",
      },
    ]);
    expect(extraRecordsOf(snapshot).map((record) => record.tag)).toEqual([
      "SUBM",
      "_PLAC",
    ]);
    const header = parseStoredNode(snapshot.meta.get("gedcom_header"));
    expect(header && pathValue(header, "SOUR")).toBe("FAMILY_HISTORIAN");
    expect(header && pathValue(header, "SOUR", "CORP")).toBe(
      "Calico Pie Limited"
    );
  });
});

describe("import: Family Tree Maker 5.5.1", () => {
  const { report, snapshot } = familyTreeMaker;
  const tree = lookups(snapshot);

  test("report and home person", () => {
    expect(report.counts).toMatchObject({
      citations: 3,
      families: 2,
      persons: 6,
      repositories: 1,
      sources: 3,
    });
    expect(report.homePersonId).toBe(tree.person("@I1@").id);
    expect(report.preservedTags).toMatchObject({
      _APID: 2,
      _META: 1,
    });
    expect(report.preservedTags._PHOTO).toBeUndefined();
  });

  test("name pieces, nickname and married name", () => {
    expect(
      tree
        .names("@I1@")
        .map((name) => [name.type, name.given, name.surname, name.nickname])
    ).toEqual([
      ["birth", "Mary Elizabeth", "Jones", "Polly"],
      ["married", "Mary Elizabeth", "Miller", null],
    ]);
    expect(tree.names("@I2@")[0]).toMatchObject({
      given: "William Henry",
      suffix: "Jr.",
      surname: "Miller",
    });
  });

  test("vendor events: _MILT, _DEST, typed EVEN and _PRIM", () => {
    const events = tree.eventsOf("@I2@");
    expect(
      events.map((event) => [event.type, event.gedcomTag, event.isPrimary])
    ).toEqual([
      ["birth", "BIRT", true],
      ["military", "_MILT", true],
      ["occupation", "OCCU", false],
      ["occupation", "OCCU", true],
      ["custom", "EVEN", true],
      ["death", "DEAT", true],
    ]);
    expect(events[1]).toMatchObject({
      dateValue: "BET 1898 AND 1899",
      value: "Private, 7th Illinois Volunteer Infantry",
    });
    expect(events[4]).toMatchObject({
      customLabel: "Arrival",
      value: "Arrived on the SS Bremen",
    });
    const destination = tree
      .eventsOf("@I1@")
      .find((event) => event.gedcomTag === "_DEST");
    expect(destination).toMatchObject({ customLabel: "_DEST", type: "custom" });
    expect(
      tree.familyEvents("@F2@").map((event) => [event.type, event.gedcomTag])
    ).toEqual([
      ["marriage", "MARR"],
      ["separation", "_SEPR"],
      ["divorce", "DIV"],
    ]);
  });

  test("_FREL / _MREL set the relation per parent", () => {
    expect(tree.partners("@F2@")).toEqual(["1:@I2@", "2:@I1@"]);
    expect(
      tree.children("@F2@").map((row) => [row.child, ...row.relations])
    ).toEqual([
      ["@I4@", "step", "biological"],
      ["@I5@", "biological", "biological"],
      ["@I6@", "adopted", "adopted"],
    ]);
    expect(
      tree.children("@F1@").map((row) => [row.child, ...row.relations])
    ).toEqual([["@I4@", "biological", "biological"]]);
    expect(snapshot.familiesByChild.get(tree.person("@I4@").id)).toHaveLength(
      2
    );
  });

  test("inline citations become a source; pointer citations are shared", () => {
    const bible = [...snapshot.sources.values()].find(
      (source) => source.title === "Family bible of Mary Jones"
    );
    expect(bible?.gedcomXref).toBeNull();
    const [entry] = snapshot.citationsBySource.get(bible?.id ?? "") ?? [];
    expect(entry).toMatchObject({
      quality: 2,
      transcription: "Mary Elizabeth, born Febr. 3rd 1880",
    });
    const [census] =
      snapshot.citationsBySource.get(tree.source("@S1@").id) ?? [];
    expect(census?.extensions).toEqual([
      { tag: "_APID", value: "1,7602::12345678" },
    ]);
    expect(
      snapshot.citationLinksByCitation
        .get(census?.id ?? "")
        ?.map((link) => link.targetKind)
        .toSorted()
    ).toEqual(["event", "name"]);
  });

  test("media without file content are catalogued without their file", () => {
    const [item] = [...snapshot.media.values()];
    expect(snapshot.media.size).toBe(1);
    expect(report.missingMediaFiles).toBe(1);
    expect(item).toMatchObject({
      byteSize: 0,
      fileExtension: "jpg",
      gedcomXref: "@M1@",
      mimeType: "image/jpeg",
      originalName:
        "C:\\Users\\Pat\\Documents\\Family Tree Maker\\Miller Media\\Mary Jones 1900.jpg",
      title: "Mary Jones, about 1900",
    });
    expect(item && hasMediaFile(item)).toBe(false);
    const person = tree.person("@I1@");
    expect(person.extensions).toBeNull();
    expect(person.primaryMediaId).toBe(item?.id ?? "");
    expect(
      snapshot.mediaLinksByTarget
        .get(`person:${person.id}`)
        ?.map((link) => link.mediaId)
    ).toEqual([item?.id ?? ""]);
  });
});

describe("import: GEDCOM 7.0", () => {
  const { report, snapshot } = gedcomSeven;
  const tree = lookups(snapshot);

  test("report", () => {
    expect(report.version).toBe("7.0");
    expect(report.counts).toEqual({
      citations: 1,
      events: 14,
      families: 3,
      media: 2,
      notes: 5,
      persons: 6,
      places: 7,
      repositories: 1,
      sources: 1,
    });
    expect(report.preservedTags).toMatchObject({
      _WAPPEN: 1,
      CROP: 1,
      EXID: 1,
      MIME: 1,
    });
    expect(report.preservedTags).not.toHaveProperty("TRAN");
  });

  test("structured names, name types and translations", () => {
    const [birth, immigrant, religious] = tree.names("@I1@");
    expect(birth).toMatchObject({
      callName: "Wilhelm",
      given: "Friedrich Wilhelm",
      prefix: "Dr.",
      suffix: "d. Ä.",
      surname: "Brandt",
      surnamePrefix: "von",
      type: "birth",
    });
    expect(birth?.extensions).toBeNull();
    expect(birth?.forms).toEqual([
      {
        given: "Frederick William",
        language: "en",
        nickname: null,
        prefix: null,
        suffix: null,
        surname: "of Brandt",
        surnameFirst: false,
        surnamePrefix: null,
      },
    ]);
    expect(immigrant).toMatchObject({ given: "Frédéric", type: "immigrant" });
    expect(religious).toMatchObject({
      extensions: [{ tag: "TYPE", value: "Ordensname" }],
      given: "Bruder Anselm",
      surname: null,
      type: "religious",
    });
  });

  test("person-level identifiers and extensions", () => {
    const person = tree.person("@I1@");
    expect(person.uid).toBe("5a1b3c5d-7e9f-4a1b-8c3d-5e7f9a1b3c5d");
    expect(person.extensions).toEqual([
      {
        children: [
          { tag: "TYPE", value: "https://www.familysearch.org/ark:/61903/4:1" },
        ],
        tag: "EXID",
        value: "9XYZ-123",
      },
      { tag: "_WAPPEN", value: "Drei Lindenblätter auf silbernem Grund" },
    ]);
    expect(snapshot.associationsByPerson.get(person.id)).toMatchObject([
      {
        associateId: tree.person("@I5@").id,
        role: "friend",
        roleDetail: null,
      },
    ]);
    expect(tree.person("@I5@").sex).toBe("X");
  });

  test("dates with phrases, Julian and French Republican calendars", () => {
    const events = tree.eventsOf("@I1@");
    const [birth] = events;
    const death = events.at(-1);
    expect(birth?.dateValue).toBe(
      "JULIAN 4 MAR 1700 (4. März 1699/1700 alten Stils)"
    );
    expect(birth?.extensions).toEqual([
      { children: [{ tag: "LANG", value: "de" }], shell: true, tag: "PLAC" },
    ]);
    expect(death?.dateValue).toBe(
      "FRENCH_R 3 VEND 3 (am dritten Tage des Weinmonats)"
    );
    const [principal] = snapshot.participantsByEvent.get(death?.id ?? "") ?? [];
    expect(principal).toMatchObject({
      age: "94y",
      extensions: [
        {
          children: [{ tag: "PHRASE", value: "im 95. Lebensjahr" }],
          tag: "AGE",
        },
      ],
    });
  });

  test("event-level ASSO with roles, @VOID@ and phrases", () => {
    const baptism = tree
      .eventsOf("@I1@")
      .find((event) => event.type === "baptism");
    expect(baptism?.gedcomTag).toBe("BAPM");
    expect(baptism && tree.participants(baptism)).toEqual([
      {
        person: "@I1@",
        personPhrase: null,
        role: "principal",
        roleDetail: null,
      },
      {
        person: "@I4@",
        personPhrase: null,
        role: "godparent",
        roleDetail: null,
      },
      {
        person: null,
        personPhrase: "Hans Müller, Schmied",
        role: "witness",
        roleDetail: null,
      },
      {
        person: "@I5@",
        personPhrase: null,
        role: "officiant",
        roleDetail: "Clergy",
      },
      {
        person: null,
        personPhrase: "die alte Müllerin",
        role: "midwife",
        roleDetail: null,
      },
      {
        person: "@I2@",
        personPhrase: null,
        role: "friend",
        roleDetail: "Nachbarin der Familie",
      },
    ]);
    const [marriage] = tree.familyEvents("@F1@");
    expect(marriage && tree.participants(marriage)).toEqual([
      {
        person: "@I5@",
        personPhrase: null,
        role: "officiant",
        roleDetail: null,
      },
      {
        person: "@I4@",
        personPhrase: null,
        role: "witness",
        roleDetail: "Brautführer",
      },
    ]);
  });

  test("NO structures become negated events", () => {
    const negated = tree.eventsOf("@I1@").find((event) => event.isNegated);
    expect(negated).toMatchObject({
      dateValue: "FROM 1730 TO 1760",
      gedcomTag: "NATU",
      isPrimary: false,
      type: "naturalization",
    });
    expect(snapshot.notesByTarget.get(`event:${negated?.id}`)?.[0]?.body).toBe(
      "Im Bürgerbuch nicht verzeichnet."
    );
    expect(
      tree.familyEvents("@F1@").map((event) => [event.type, event.isNegated])
    ).toEqual([
      ["marriage", false],
      ["divorce", true],
    ]);
    expect(tree.family("@F1@").type).toBe("marriage");
  });

  test("families: phrases, @VOID@ partner and refined adoption", () => {
    expect(tree.family("@F1@").extensions).toEqual([
      {
        children: [{ tag: "PHRASE", value: "der Bräutigam" }],
        pointer: "@I1@",
        shell: true,
        tag: "HUSB",
      },
    ]);
    expect(tree.partners("@F2@")).toEqual(["1:@I1@"]);
    expect(tree.family("@F2@").extensions).toEqual([
      {
        children: [{ tag: "PHRASE", value: "Name der zweiten Frau unbekannt" }],
        pointer: "@VOID@",
        tag: "WIFE",
      },
    ]);
    expect(tree.partners("@F3@")).toEqual(["2:@I2@"]);
    expect(
      tree.children("@F2@").map((row) => [row.child, ...row.relations])
    ).toEqual([["@I6@", "adopted", "biological"]]);
    expect(
      tree.children("@F3@").map((row) => [row.child, ...row.relations])
    ).toEqual([["@I6@", "biological", "biological"]]);
  });

  test("shared notes are attached to every referencing record", () => {
    const shared = [...snapshot.notes.values()].filter(
      (note) => note.gedcomXref === "@N1@"
    );
    expect(shared.map((note) => note.targetKind).toSorted()).toEqual([
      "person",
      "person",
      "source",
    ]);
    expect(shared[0]).toMatchObject({
      body: "Die Familie von Brandt stammt aus dem Amt Rochlitz.\nWappen: drei Lindenblätter.",
      extensions: [
        { tag: "MIME", value: "text/plain" },
        { tag: "LANG", value: "de" },
      ],
    });
    const inline = [...snapshot.notes.values()].find((note) =>
      note.body.startsWith("Persönliche")
    );
    expect(inline).toMatchObject({
      body: "Persönliche Notiz mit @ Zeichen.",
      extensions: [{ tag: "LANG", value: "de" }],
      gedcomXref: null,
    });
  });
});

test("a person's REFN numbers are read where they are kept, not reported as unknown", async () => {
  const { report, snapshot } = await importText(
    [
      "0 HEAD",
      "1 GEDC",
      "2 VERS 7.0",
      "0 @I1@ INDI",
      "1 NAME Max /Muster/",
      "1 REFN 12",
      "2 TYPE Ortsfamilienbuch",
      "1 REFN 1",
      "1 _UNKNOWN x",
      "0 TRLR",
      "",
    ].join("\n")
  );
  const person = lookups(snapshot).person("@I1@");
  expect(referenceNumbersOf(snapshot, person.id)).toEqual([
    { type: "Ortsfamilienbuch", value: "12" },
    { type: null, value: "1" },
  ]);
  expect(report.preservedTags).toEqual({ _UNKNOWN: 1 });
});

test("an adoption's family is read where it is kept; numbers of a family still count as kept", async () => {
  const { report } = await importText(
    [
      "0 HEAD",
      "1 GEDC",
      "2 VERS 5.5.1",
      "0 @I1@ INDI",
      "1 NAME Karl /Beispiel/",
      "1 FAMS @F1@",
      "0 @I2@ INDI",
      "1 NAME Lena /Beispiel/",
      "1 FAMC @F1@",
      "1 ADOP",
      "2 FAMC @F1@",
      "3 ADOP HUSB",
      "0 @F1@ FAM",
      "1 HUSB @I1@",
      "1 CHIL @I2@",
      "1 REFN 7",
      "0 TRLR",
      "",
    ].join("\n")
  );
  expect(report.preservedTags).toEqual({ REFN: 1 });
});

test("a family's _STAT in another program's spelling gives the type and is not reported as unknown", async () => {
  const { report, snapshot } = await importText(
    [
      "0 HEAD",
      "1 GEDC",
      "2 VERS 7.0",
      "0 @I1@ INDI",
      "1 NAME Jonas /Probe/",
      "1 FAMS @F1@",
      "0 @I2@ INDI",
      "1 NAME Mia /Probe/",
      "1 FAMS @F1@",
      "0 @F1@ FAM",
      "1 _STAT Partners",
      "1 HUSB @I1@",
      "1 WIFE @I2@",
      "0 @F2@ FAM",
      "1 _STAT Partners",
      "2 _NOTE x",
      "0 TRLR",
      "",
    ].join("\n")
  );
  expect(lookups(snapshot).family("@F1@").type).toBe("unmarried");
  expect(report.preservedTags).toEqual({ _STAT: 1 });
});
