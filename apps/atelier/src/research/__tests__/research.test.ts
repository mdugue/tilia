import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  addPlace,
  childrenOf,
  displayName,
  fromCanonical,
  openTreeStore,
  parentsOf,
  partnersOf,
  placeLabel,
  siblingsOf,
} from "@urahn/core";
import type { Tx } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { adoptRelative } from "../adopt";
import { briefRelativesOf, researchBriefOf } from "../brief";
import { findingsOf } from "../compare";
import { researchLeadsOf } from "../leads";
import { adoptNotice, noticeCitationOf } from "../notice";
import type {
  Passage,
  RecordPerson,
  RecordRelative,
  ResearchRecord,
} from "../types";

const entry = (
  id: string,
  [given, surname]: readonly [string, string],
  facts: Partial<RecordPerson> = {}
): RecordPerson => ({
  birth: { date: null, place: null },
  death: { date: null, place: null },
  given,
  id,
  sex: "U",
  surname,
  url: `https://www.wikitree.com/wiki/${id}`,
  ...facts,
});

const born = (date: string, place: string | null = null) => ({
  birth: { date, place },
});

const HEINRICH = entry("Meier-1", ["Heinrich", "Meier"], {
  ...born("1770", "Lindenau, Sachsen"),
  death: { date: "4 MAY 1830", place: null },
  sex: "M",
});
const MARIE = entry("Vogel-2", ["Marie", "Vogel"], {
  ...born("ABT 1775"),
  sex: "F",
});
const ANNA = entry("Schaefer-3", ["Anna Katharina", "Schäfer"], {
  ...born("1804"),
  sex: "F",
});
const KARL = entry("Meier-4", ["Karl", "Meier"], {
  ...born("1828"),
  sex: "M",
});
const EMMA = entry("Meier-5", ["Emma", "Meier"], {
  ...born("1831"),
  sex: "F",
});
const GEORG = entry("Meier-6", ["Georg", "Meier"], {
  ...born("1799"),
  sex: "M",
});

const relative = (
  relation: RecordRelative["relation"],
  person: RecordPerson,
  coParentId: string | null = null
): RecordRelative => ({ coParentId, person, relation });

const RECORD: ResearchRecord = {
  person: entry("Meier-7", ["Johann", "Meier"], { ...born("1801"), sex: "M" }),
  relatives: [
    relative("parent", HEINRICH),
    relative("parent", MARIE),
    relative("partner", ANNA),
    relative("child", KARL, ANNA.id),
    relative("child", EMMA, ANNA.id),
    relative("sibling", GEORG),
  ],
  site: "WikiTree",
};

const byName = (a: string | null, b: string | null): number =>
  (a ?? "").localeCompare(b ?? "", "de");

/** Johann Meier, born 1801 in Lindenau, alone in his tree. */
const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
  });
  const johann = await store.write((tx) => {
    const saxony = addPlace(tx, { name: "Sachsen" });
    const id = addPerson(tx, {
      name: { given: "Johann", surname: "Meier" },
      sex: "M",
    });
    addEvent(tx, {
      date: fromCanonical("12 MAR 1801"),
      placeId: addPlace(tx, { name: "Lindenau", parentId: saxony }),
      principalId: id,
      type: "birth",
    });
    return id;
  });
  const adopt = async (which: RecordRelative) => {
    const snapshot = await store.snapshot();
    return await store.write((tx) =>
      adoptRelative(tx, snapshot, johann, RECORD, which)
    );
  };
  const states = async () => {
    const snapshot = await store.snapshot();
    return findingsOf(snapshot, johann, RECORD).map(
      ({ relative: { person }, state }) => `${person.given}: ${state}`
    );
  };
  return { adopt, johann, states, store };
};

describe("researchBriefOf", () => {
  test("names the person and the relatives, private ones left out", async () => {
    const { johann, store } = await setup();
    await store.write((tx) => {
      const wife = addPerson(tx, {
        name: { given: "Anna", surname: "Schäfer" },
        sex: "F",
      });
      const child = addPerson(tx, { isPrivate: true, name: { given: "Ida" } });
      const family = addFamily(tx, { partner1Id: johann, partner2Id: wife });
      addChild(tx, family, child);
    });
    const snapshot = await store.snapshot();
    const brief = researchBriefOf(snapshot, johann, "de");
    expect(brief?.person).toEqual({
      birth: { date: "12 MAR 1801", place: "Lindenau, Sachsen" },
      death: { date: null, place: null },
      given: "Johann",
      sex: "M",
      surname: "Meier",
    });
    expect(
      brief?.relatives.map(({ relation, person }) => [relation, person.given])
    ).toEqual([["partner", "Anna"]]);
    // Who they are in the tree, in the same order.
    expect(
      briefRelativesOf(snapshot, johann).map(([relation, id]) => [
        relation,
        snapshot.namesByPerson.get(id)?.[0]?.given,
      ])
    ).toEqual([["partner", "Anna"]]);
  });

  test("a private person or one without a surname is not searched", async () => {
    const { store } = await setup();
    const [secret, nameless] = await store.write((tx) => [
      addPerson(tx, { isPrivate: true, name: { given: "A", surname: "B" } }),
      addPerson(tx, { name: { given: "Anna" } }),
    ]);
    const snapshot = await store.snapshot();
    expect(researchBriefOf(snapshot, secret ?? "", "de")).toBeNull();
    expect(researchBriefOf(snapshot, nameless ?? "", "de")).toBeNull();
  });
});

describe("findingsOf", () => {
  test("everyone the entry names and the tree does not have is new", async () => {
    const { states } = await setup();
    expect(await states()).toEqual([
      "Heinrich: new",
      "Marie: new",
      "Anna Katharina: new",
      "Karl: new",
      "Emma: new",
      "Georg: new",
    ]);
  });

  test("a wife with her married name is the one the entry names", async () => {
    const { johann, states, store } = await setup();
    await store.write((tx) => {
      const wife = addPerson(tx, {
        name: { given: "Catharina", surname: "Meyer" },
        sex: "F",
      });
      addFamily(tx, { partner1Id: johann, partner2Id: wife });
    });
    expect(await states()).not.toContain("Anna Katharina: new");
  });

  test("another father in the tree is a contradiction, not a gap", async () => {
    const { johann, states, store } = await setup();
    await store.write((tx) => {
      const father = addPerson(tx, {
        name: { given: "Wilhelm", surname: "Meier" },
        sex: "M",
      });
      addChild(tx, addFamily(tx, { partner1Id: father }), johann);
    });
    const found = await states();
    expect(found).toContain("Heinrich: contradicts");
    expect(found).toContain("Marie: new");
  });

  test("somebody already in the tree is named, not added again", async () => {
    const { states, store } = await setup();
    await store.write((tx) => {
      const id = addPerson(tx, {
        name: { given: "Georg", surname: "Mayer" },
        sex: "M",
      });
      addEvent(tx, {
        date: fromCanonical("1799"),
        principalId: id,
        type: "birth",
      });
    });
    expect(await states()).toContain("Georg: elsewhere");
  });

  test("dates that cannot be are said", async () => {
    const { johann, store } = await setup();
    const boy = entry("Meier-8", ["Heinrich", "Meier"], {
      ...born("1795"),
      sex: "M",
    });
    const dead = entry("Meier-9", ["Eva", "Vogel"], {
      death: { date: "1790", place: null },
      sex: "F",
    });
    const findings = findingsOf(await store.snapshot(), johann, {
      ...RECORD,
      relatives: [relative("parent", boy), relative("parent", dead)],
    });
    expect(findings.map(({ doubts }) => doubts)).toEqual([
      ["parent_age"],
      ["parent_dead"],
    ]);
  });
});

describe("adoptRelative", () => {
  test("the whole family comes in as one, whatever is taken over first", async () => {
    const orders = [
      RECORD.relatives,
      RECORD.relatives.toReversed(),
      [3, 2, 0, 5, 4, 1].flatMap((at) => RECORD.relatives[at] ?? []),
    ];
    const outcomes: unknown[] = [];
    for (const order of orders) {
      // oxlint-disable-next-line no-await-in-loop -- one tree after another
      const { adopt, johann, states, store } = await setup();
      for (const which of order) {
        // oxlint-disable-next-line no-await-in-loop -- each builds on the last
        await adopt(which);
      }
      // oxlint-disable-next-line no-await-in-loop -- one tree after another
      const snapshot = await store.snapshot();
      const names = (ids: (string | null)[]) =>
        ids
          .map((id) => (id ? displayName(snapshot, id) : null))
          .toSorted(byName);
      // oxlint-disable-next-line no-await-in-loop -- one tree after another
      expect(await states()).toEqual([]);
      expect(snapshot.families.size).toBe(2);
      outcomes.push({
        children: names(childrenOf(snapshot, johann).map((l) => l.childId)),
        parents: names(parentsOf(snapshot, johann).map((l) => l.parentId)),
        partners: names(partnersOf(snapshot, johann).map((l) => l.partnerId)),
        siblings: names(siblingsOf(snapshot, johann)),
      });
    }
    const expected = {
      children: ["Emma Meier", "Karl Meier"],
      parents: ["Heinrich Meier", "Marie Vogel"],
      partners: ["Anna Katharina Schäfer"],
      siblings: ["Georg Meier"],
    };
    expect(outcomes).toEqual([expected, expected, expected]);
  });

  test("a child of another mother gets a family of its own", async () => {
    const { adopt, johann, store } = await setup();
    await adopt(relative("child", KARL, ANNA.id));
    const other = entry("Meier-10", ["Otto", "Meier"], { sex: "M" });
    await adopt(relative("child", other, "Kranz-1"));
    const snapshot = await store.snapshot();
    expect(snapshot.familiesByPartner.get(johann)).toHaveLength(2);
  });

  test("name, birth, death and tie carry one citation of the entry", async () => {
    const { adopt, store } = await setup();
    const father = await adopt(relative("parent", HEINRICH));
    await adopt(relative("parent", MARIE));
    const snapshot = await store.snapshot();
    // The source is founded once, the place found again.
    expect([...snapshot.sources.values()].map((s) => s.title)).toEqual([
      "WikiTree",
    ]);
    expect(snapshot.places.size).toBe(2);
    const citation = [...snapshot.citations.values()].find(
      (each) => each.page === HEINRICH.id
    );
    expect(citation).toMatchObject({
      sourceKind: "authored",
      url: HEINRICH.url,
    });
    expect(
      (snapshot.citationLinksByCitation.get(citation?.id ?? "") ?? [])
        .map((link) => link.targetKind)
        .toSorted()
    ).toEqual(["event", "event", "family", "name"]);
    const birth = snapshot.participationsByPerson
      .get(father)
      ?.map((part) => snapshot.events.get(part.eventId))
      .find((event) => event?.type === "birth");
    expect(birth?.dateValue).toBe("1770");
    expect(placeLabel(snapshot, birth?.placeId)).toBe("Lindenau, Sachsen");
  });

  test("one step takes it back", async () => {
    const { adopt, states, store } = await setup();
    const before = await states();
    await adopt(relative("partner", ANNA));
    await store.undo();
    expect(await states()).toEqual(before);
    const { families } = await store.snapshot();
    expect(families.size).toBe(0);
  });
});

const person = (
  tx: Tx,
  given: string,
  date: string,
  isPrivate = false
): string => {
  const id = addPerson(tx, {
    isPrivate,
    name: { given, surname: "Meier" },
    sex: "M",
  });
  addEvent(tx, {
    date: fromCanonical(date),
    placeId: addPlace(tx, { name: "Lindenau" }),
    principalId: id,
    type: "birth",
  });
  return id;
};

describe("researchLeadsOf", () => {
  /** 1 January 2026, so that nobody's age depends on the day of the test. */
  const TODAY = 2_461_042;

  test("says which parent is missing, and how many relatives help", async () => {
    const { johann, store } = await setup();
    expect(researchLeadsOf(await store.snapshot(), TODAY)).toEqual([
      {
        knownParent: null,
        personId: johann,
        relativeCount: 0,
      },
    ]);
  });

  test("leaves out the living, the private and who is known too vaguely", async () => {
    const { johann, store } = await setup();
    await store.write((tx) => {
      person(tx, "Lebend", "1990");
      person(tx, "Privat", "1800", true);
      person(tx, "Vage", "BEF 1800");
      person(tx, "N. N.", "1800");
    });
    const leads = researchLeadsOf(await store.snapshot(), TODAY);
    expect(leads.map(({ personId }) => personId)).toEqual([johann]);
  });

  test("a family lacking a parent stands once, before who has no relatives", async () => {
    const { johann, store } = await setup();
    const [father, ...children] = await store.write((tx) => {
      const ids = ["1770", "1799", "1804"].map((year) =>
        person(tx, `Kind ${year}`, year)
      );
      const [parent = "", ...rest] = ids;
      const familyId = addFamily(tx, { partner1Id: parent });
      for (const childId of rest) {
        addChild(tx, familyId, childId);
      }
      return ids;
    });
    const leads = researchLeadsOf(await store.snapshot(), TODAY);
    expect(leads).toHaveLength(3);
    expect(leads.at(-1)?.personId).toBe(johann);
    const ofFamily = leads.filter(({ personId }) =>
      children.includes(personId)
    );
    expect(ofFamily).toHaveLength(1);
    expect(ofFamily[0]?.knownParent).toBe("M");
    expect(leads.map(({ personId }) => personId)).toContain(father ?? "");
  });
});

test("a notice is cited on the person, its paper once", async () => {
  const { johann, store } = await setup();
  const passage: Passage = {
    archive: null,
    date: "14 DEC 1857",
    id: "AB12-1",
    kind: "newspaper",
    page: "4",
    text: "Geftern verschied der Bauer Johann Meier.",
    title: "Lindenauer Bote",
    url: "https://example.org/AB12?issuepage=4",
  };
  const other = { ...passage, url: "https://example.org/CD34?issuepage=1" };
  for (const each of [passage, other]) {
    // oxlint-disable-next-line no-await-in-loop -- the second sees the first
    const snapshot = await store.snapshot();
    expect(noticeCitationOf(snapshot, johann, each)).toBeNull();
    // oxlint-disable-next-line no-await-in-loop -- as above
    await store.write((tx) =>
      adoptNotice(tx, snapshot, johann, each, {
        note: "Unsicher.",
        page: "S. 4",
      })
    );
  }
  const snapshot = await store.snapshot();
  expect(snapshot.sources.size).toBe(1);
  const id = noticeCitationOf(snapshot, johann, passage);
  expect(snapshot.citations.get(id ?? "")).toMatchObject({
    dateValue: "14 DEC 1857",
    note: "Unsicher.",
    page: "S. 4",
    sourceKind: "derivative",
    transcription: passage.text,
  });
});

test("a file is cited with its fonds, and the archive that keeps it", async () => {
  const { johann, store } = await setup();
  const file: Passage = {
    archive: "Staatsarchiv Tannberg",
    date: "FROM 1839 TO 1906",
    id: "FILE1",
    kind: "archive",
    page: "12 Nr. 7",
    text: "Meier, Johann: Auswanderung",
    title: "Amt Lindenau",
    url: "https://example.org/FILE1",
  };
  const elsewhere = {
    ...file,
    archive: "Stadtarchiv Lindenau",
    url: "https://example.org/FILE2",
  };
  const again = { ...file, url: "https://example.org/FILE3" };
  for (const each of [file, elsewhere, again]) {
    // oxlint-disable-next-line no-await-in-loop -- the next sees the last
    const snapshot = await store.snapshot();
    // oxlint-disable-next-line no-await-in-loop -- as above
    await store.write((tx) =>
      adoptNotice(tx, snapshot, johann, each, { note: null, page: each.page })
    );
  }
  const snapshot = await store.snapshot();
  // The same fonds name in two archives is two sources.
  expect(snapshot.repositories.size).toBe(2);
  expect(snapshot.sources.size).toBe(2);
  const id = noticeCitationOf(snapshot, johann, file);
  expect(snapshot.citations.get(id ?? "")).toMatchObject({
    dateValue: "FROM 1839 TO 1906",
    page: "12 Nr. 7",
    sourceKind: "derivative",
    transcriptionStatus: "manual",
  });
});
