import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";

import { fromCanonical } from "../../../dates";
import type { HistoricalDate } from "../../../dates";
import { exportGedcom, importGedcom } from "../../../gedcom";
import {
  ahnentafel,
  describeKinship,
  findAllKinships,
  findKinship,
  implexStats,
} from "../../../kinship";
import { runSanityChecks } from "../../../sanity";
import { birthOf, displayName, parentsOf, placeLabel } from "../../../snapshot";
import type { TreeSnapshot } from "../../../snapshot";
import { openTreeStore } from "../../../store";
import { createBunSqliteTestAdapter } from "../../../testing";
import {
  digestTree,
  GENERATION_TIMEOUT_MS,
  openTestStore,
  UUID_V7,
} from "../../__tests__/support";
import { jdnOf } from "../../kit/dates";
import { SHOWCASE } from "../showcase";
import type { ShowcaseCase } from "../showcase";
import {
  buildLargeDemo,
  createLargeDemoTree,
  LARGE_DEMO_PROJECT_NAME,
} from "../tree";
import type { LargeDemoBuild } from "../tree";

/*
 * One generated tree is shared by all tests of this file; generating it is
 * what the performance test measures.
 */
interface Fixture {
  build: LargeDemoBuild;
  snapshot: TreeSnapshot;
  homePersonId: string;
  personCount: number;
  milliseconds: number;
  digest: Awaited<ReturnType<typeof digestTree>>;
}

setDefaultTimeout(GENERATION_TIMEOUT_MS);

let fixture: Fixture;

const personId = (key: string): string => {
  const id = fixture.build.showcase.persons.get(key);
  if (id === undefined) {
    throw new Error(`No showcase person "${key}"`);
  }
  return id;
};

const ALL_CASES: ShowcaseCase[] = SHOWCASE.flatMap((module) => module.cases);
const TODAY = jdnOf(2026, 6, 1);

beforeAll(async () => {
  const store = await openTestStore();
  const started = performance.now();
  const result = await createLargeDemoTree(store);
  const milliseconds = performance.now() - started;
  fixture = {
    build: buildLargeDemo(),
    digest: await digestTree(store),
    homePersonId: result.homePersonId,
    milliseconds,
    personCount: result.personCount,
    snapshot: await store.snapshot(),
  };
}, GENERATION_TIMEOUT_MS);

describe("large demo tree", () => {
  test("is generated and written within the budget of one click", () => {
    expect(fixture.milliseconds).toBeLessThan(3000);
  });

  test("has about 3000 persons in twelve generations", () => {
    const { snapshot } = fixture;
    expect(snapshot.meta.get("name")).toBe(LARGE_DEMO_PROJECT_NAME);
    expect(snapshot.persons.size).toBe(fixture.personCount);
    expect(snapshot.persons.size).toBeGreaterThan(2800);
    expect(snapshot.persons.size).toBeLessThan(3200);
    expect(snapshot.families.size).toBeGreaterThan(500);
    expect(snapshot.events.size).toBeGreaterThan(9000);
    expect(snapshot.places.size).toBeGreaterThan(50);
    expect(snapshot.sources.size).toBeGreaterThan(100);
    expect(snapshot.citations.size).toBeGreaterThan(2500);
    expect(snapshot.notes.size).toBeGreaterThan(40);
    expect(snapshot.tasks.size).toBeGreaterThan(20);
    const years = [...snapshot.persons.keys()]
      .map((id) => birthOf(snapshot, id)?.dateSortMin)
      .filter((jdn) => jdn !== null && jdn !== undefined);
    expect(Math.min(...years)).toBeLessThan(jdnOf(1660));
    expect(Math.max(...years)).toBeGreaterThan(jdnOf(2005));
    const living = [...snapshot.persons.values()].filter(
      (person) => person.isLiving === true
    );
    expect(living.length).toBeGreaterThan(150);
    expect(living.some((person) => person.isPrivate)).toBe(true);
  });

  test("has no event in the future and no working children", () => {
    const { snapshot } = fixture;
    const youngest = jdnOf(2008);
    for (const event of snapshot.events.values()) {
      expect(event.dateSortMin ?? 0).toBeLessThan(TODAY);
      if (event.type === "occupation" || event.type === "marriage") {
        for (const row of snapshot.participantsByEvent.get(event.id) ?? []) {
          const born = birthOf(snapshot, row.personId ?? "")?.dateSortMin;
          expect(born ?? 0).toBeLessThan(youngest);
        }
      }
    }
    for (const family of snapshot.families.keys()) {
      const wedding = (snapshot.eventsByFamily.get(family) ?? []).find(
        (event) => event.type === "marriage"
      );
      for (const partner of snapshot.partnersByFamily.get(family) ?? []) {
        const born = birthOf(snapshot, partner.personId)?.dateSortMin;
        if (wedding?.dateSortMin && born) {
          expect(wedding.dateSortMin - born).toBeGreaterThan(12 * 365);
        }
      }
    }
  });

  test("writes the tree as one atomic batch", async () => {
    const adapter = createBunSqliteTestAdapter();
    const store = await openTreeStore(adapter);
    const before = adapter.batchCount();
    await createLargeDemoTree(store, { persons: 400 });
    // One batch for all rows, one for rebuilding the search index.
    expect(adapter.batchCount() - before).toBe(2);
    const hits = await store.search("Hartmann");
    expect(hits.length).toBeGreaterThan(5);
  });

  test("is deterministic including every id", async () => {
    const store = await openTestStore();
    const again = await createLargeDemoTree(store);
    const digest = await digestTree(store);
    expect(again.homePersonId).toBe(fixture.homePersonId);
    expect(digest.ids).toEqual(fixture.digest.ids);
    expect(digest.hash).toBe(fixture.digest.hash);
    expect(digest.ids.every((id) => UUID_V7.test(id))).toBe(true);
    expect(new Set(digest.ids).size).toBe(digest.ids.length);
  });

  test("keeps the showcase ids for another seed and size", async () => {
    const store = await openTestStore();
    const other = await createLargeDemoTree(store, { persons: 500, seed: 9 });
    const digest = await digestTree(store);
    expect(other.homePersonId).toBe(fixture.homePersonId);
    expect(other.personCount).toBeGreaterThan(350);
    expect(other.personCount).toBeLessThan(700);
    expect(digest.hash).not.toBe(fixture.digest.hash);
    const again = buildLargeDemo({ persons: 500, seed: 9 });
    for (const [key, id] of fixture.build.showcase.persons) {
      expect(again.showcase.persons.get(key)).toBe(id);
    }
  });

  test("pins the documented id of the home person", () => {
    expect(fixture.homePersonId).toBe("018cc251-f531-706a-8393-56f6017d6b0a");
    expect(displayName(fixture.snapshot, fixture.homePersonId)).toBe(
      "Clara Hartmann"
    );
  });

  test("weaves every showcase hook into the mass", () => {
    const { build, snapshot } = fixture;
    expect(build.sim.unresolved).toEqual([]);
    expect(build.woven).toBe(build.showcase.hooks.length);
    for (const hook of build.showcase.hooks) {
      expect(parentsOf(snapshot, hook.personId).length).toBe(2);
    }
    for (const seed of build.showcase.seeds) {
      expect(snapshot.familiesByPartner.get(seed.id)?.length).toBeGreaterThan(
        0
      );
    }
  });
});

describe("showcase cases", () => {
  test("refer to existing persons and families", () => {
    const { showcase } = fixture.build;
    for (const entry of ALL_CASES) {
      for (const key of entry.persons) {
        expect(fixture.snapshot.persons.has(personId(key))).toBe(true);
      }
      if (entry.family) {
        const familyId = showcase.families.get(entry.family) ?? "";
        expect(fixture.snapshot.families.has(familyId)).toBe(true);
      }
    }
    expect(new Set(ALL_CASES.map((entry) => entry.id)).size).toBe(
      ALL_CASES.length
    );
    expect(ALL_CASES.length).toBeGreaterThan(50);
  });

  test("have the documented kinship", () => {
    const { snapshot } = fixture;
    for (const entry of ALL_CASES) {
      for (const expected of entry.kinship ?? []) {
        const from = personId(expected.from);
        const to = personId(expected.to);
        const kinship = findKinship(snapshot, from, to);
        const term = kinship ? describeKinship(kinship, snapshot, "de") : null;
        expect(`${entry.id}: ${term}`).toBe(`${entry.id}: ${expected.term}`);
        if (expected.all) {
          const all = findAllKinships(snapshot, from, to)
            .slice(0, expected.all.length)
            .map((line) => describeKinship(line, snapshot, "de"));
          expect(all).toEqual(expected.all);
        }
      }
    }
  });

  test("give the home person implex within eight generations", () => {
    const { snapshot } = fixture;
    const stats = implexStats(snapshot, fixture.homePersonId, 8);
    const sixth = stats.at(5);
    expect(sixth?.distinct).toBeLessThan(sixth?.known ?? 0);
    const table = ahnentafel(snapshot, fixture.homePersonId, 6);
    const slots = table.filter((id) => id === personId("jgH"));
    expect(slots).toHaveLength(2);
    expect(stats.every((entry) => entry.known > 0)).toBe(true);
  });

  test("contain an endogamous cluster with several loops", () => {
    const stats = implexStats(fixture.snapshot, personId("franzX"), 4);
    expect(stats.at(2)).toMatchObject({ distinct: 6, known: 8 });
    expect(stats.at(3)?.distinct).toBeLessThan(stats.at(3)?.known ?? 0);
  });

  test("cover patchwork, adoption, foster care and guardianship", () => {
    const { snapshot } = fixture;
    const relations = (key: string) =>
      parentsOf(snapshot, personId(key)).map((link) => link.relation);
    expect(relations("herbertSc").toSorted()).toEqual([
      "adopted",
      "adopted",
      "biological",
      "biological",
    ]);
    expect(relations("ernaVo")).toContain("foster");
    expect(relations("carlNa")).toContain("guardian");
    expect(relations("ilseBa")).toContain("step");
    expect(relations("mariaFund")).toEqual([]);
    expect(relations("ernstBoe")).toEqual(["biological"]);
    expect(snapshot.familiesByPartner.get(personId("jMichaelR"))).toHaveLength(
      4
    );
    expect(snapshot.familiesByPartner.get(personId("stefanKr"))).toHaveLength(
      2
    );
    const types = new Set(
      [...snapshot.families.values()].map((family) => family.type)
    );
    expect([...types].toSorted()).toEqual([
      "civil_union",
      "marriage",
      "partnership",
      "unknown",
      "unmarried",
    ]);
    const sexes = new Set(
      [...snapshot.persons.values()].map((person) => person.sex)
    );
    expect([...sexes].toSorted()).toEqual(["F", "M", "U", "X"]);
  });

  test("cover births: 17 children, twins, triplets, stillbirth", () => {
    const { build, snapshot } = fixture;
    const family = build.showcase.families.get("sfFamily") ?? "";
    expect(snapshot.childrenByFamily.get(family)).toHaveLength(17);
    const born = (key: string) =>
      birthOf(snapshot, personId(key))?.dateValue ?? null;
    expect(born("sf06")).toBe(born("sf07"));
    expect(born("kasparHu")).toBe(born("melchiorHu"));
    expect(born("kasparHu")).toBe(born("balthasarHu"));
    const stillborn = personId("sf15");
    expect(snapshot.namesByPerson.get(stillborn) ?? []).toHaveLength(0);
    expect(snapshot.persons.get(stillborn)?.sex).toBe("U");
    const negated = [...snapshot.events.values()].filter(
      (event) => event.isNegated
    );
    expect(negated.map((event) => event.type).toSorted()).toEqual([
      "emigration",
      "marriage",
    ]);
  });

  test("cover every kind of name", () => {
    const { snapshot } = fixture;
    const types = new Set(
      [...snapshot.names.values()].map((name) => name.type)
    );
    for (const type of [
      "birth",
      "maiden",
      "married",
      "aka",
      "nobility",
      "religious",
      "immigrant",
      "variant",
    ] as const) {
      expect(types.has(type)).toBe(true);
    }
    const names = snapshot.namesByPerson.get(personId("mathiasM")) ?? [];
    const spellings = new Set(names.map((name) => name.surname));
    for (const spelling of ["Mayr", "Mair", "Meier", "Mayer", "Meyr"]) {
      expect(spellings.has(spelling)).toBe(true);
    }
    expect(displayName(snapshot, personId("carlVL"))).toBe(
      "Freiherr Carl Wilhelm von Lindenau"
    );
    expect(displayName(snapshot, personId("jgH"), "short")).toBe(
      "Gottlob Hartmann"
    );
    expect(displayName(snapshot, personId("barbaraN"))).toBe("Barbara");
    const miller = snapshot.namesByPerson.get(personId("heinrichMue")) ?? [];
    expect(miller.map((name) => name.surname)).toEqual(["Müller", "Miller"]);
    expect(
      [...snapshot.names.values()].some((name) => name.language === "la")
    ).toBe(true);
  });

  test("cover every kind of date and all four calendars", () => {
    const { snapshot } = fixture;
    const dates: HistoricalDate[] = [];
    for (const event of snapshot.events.values()) {
      if (event.dateValue) {
        dates.push(fromCanonical(event.dateValue));
      }
    }
    const kinds = new Set(dates.map((date) => date.kind));
    expect([...kinds].toSorted()).toEqual([
      "after",
      "before",
      "between",
      "period",
      "point",
      "text",
    ]);
    const points = dates.filter((date) => date.kind === "point");
    expect(new Set(points.map((date) => date.qualifier)).size).toBe(4);
    expect(
      [...new Set(points.map((date) => date.date.calendar))].toSorted()
    ).toEqual(["FRENCH_REPUBLICAN", "GREGORIAN", "HEBREW", "JULIAN"]);
    expect(points.some((date) => date.date.dualYear !== undefined)).toBe(true);
    expect(dates.some((date) => "phrase" in date && date.phrase)).toBe(true);
    const births = (
      snapshot.participationsByPerson.get(personId("christianeU")) ?? []
    )
      .map((row) => snapshot.events.get(row.eventId))
      .filter((event) => event?.type === "birth");
    expect(births).toHaveLength(2);
    expect(births.filter((event) => event?.isPrimary)).toHaveLength(1);
    expect(birthOf(snapshot, personId("mariaUh"))?.dateValue).toBe(
      "(Lichtmess 1701)"
    );
    // Julian register dates only exist in Lutheran villages before 1700.
    const switchDay = jdnOf(1700, 3, 1);
    for (const event of snapshot.events.values()) {
      if (event.dateValue?.startsWith("JULIAN")) {
        expect(event.dateSortMin ?? 0).toBeLessThan(switchDay);
      }
    }
  });

  test("cover roles, name-only participants and a pure godparent", () => {
    const { snapshot } = fixture;
    const participants = [...snapshot.participantsByEvent.values()].flat();
    const roles = new Set(participants.map((row) => row.role));
    expect([...roles].toSorted()).toEqual([
      "godparent",
      "informant",
      "midwife",
      "officiant",
      "principal",
      "witness",
    ]);
    expect(
      participants.some((row) => row.personId === null && row.personPhrase)
    ).toBe(true);
    const godmother = personId("evaTh");
    const own = snapshot.participationsByPerson.get(godmother) ?? [];
    expect(own.map((row) => row.role)).toEqual(["godparent", "godparent"]);
    expect(parentsOf(snapshot, godmother)).toEqual([]);
    const recurring = snapshot.participationsByPerson.get(
      personId("gottfriedKr")
    );
    expect(
      recurring?.filter((row) => row.role === "godparent").length
    ).toBeGreaterThan(5);
  });

  test("have hierarchical places, GOV ids and historical names", () => {
    const { snapshot } = fixture;
    const baptism = (snapshot.participationsByPerson.get(personId("jgH")) ?? [])
      .map((row) => snapshot.events.get(row.eventId))
      .find((event) => event?.type === "baptism");
    expect(placeLabel(snapshot, baptism?.placeId)).toBe(
      "Kirche St. Laurentius, Oberlinda, Amtshauptmannschaft Rochlitz, Sachsen, Deutschland"
    );
    const places = [...snapshot.places.values()];
    expect(places.filter((place) => place.govId).length).toBeGreaterThan(5);
    expect(places.filter((place) => place.lat !== null).length).toBeGreaterThan(
      50
    );
    expect(
      [...snapshot.placeNamesByPlace.values()].flat().length
    ).toBeGreaterThan(15);
  });
});

describe("plausibility of the large demo", () => {
  test("reports exactly the documented deliberate problems", () => {
    const { snapshot } = fixture;
    const serious = runSanityChecks(snapshot, { todayJdn: TODAY })
      .filter((issue) => issue.severity !== "info")
      .map((issue) => `${issue.code}:${issue.personIds.join(",")}`);
    const expected = ALL_CASES.flatMap((entry) => entry.sanity ?? [])
      .filter((finding) => finding.code !== "probably_dead_no_death")
      .filter((finding) => finding.code !== "duplicate_candidate")
      .map(
        (finding) =>
          `${finding.code}:${finding.persons.map(personId).join(",")}`
      );
    expect(serious.toSorted()).toEqual(expected.toSorted());
    expect(expected).toHaveLength(5);
  });

  test("reports the documented notes", () => {
    const issues = runSanityChecks(fixture.snapshot, { todayJdn: TODAY });
    const found = new Set(
      issues.map((issue) => `${issue.code}:${issue.personIds.join(",")}`)
    );
    for (const entry of ALL_CASES) {
      for (const finding of entry.sanity ?? []) {
        const key = `${finding.code}:${finding.persons.map(personId).join(",")}`;
        expect(found.has(key)).toBe(true);
      }
    }
    const lost = issues.filter(
      (issue) => issue.code === "probably_dead_no_death"
    );
    expect(lost).toHaveLength(1);
  });

  test("stays clean for other seeds and sizes", async () => {
    for (const options of [
      { persons: 600, seed: 3 },
      { persons: 1500, seed: 77 },
    ]) {
      const store = await openTestStore();
      await createLargeDemoTree(store, options);
      const serious = runSanityChecks(await store.snapshot(), {
        todayJdn: TODAY,
      }).filter((issue) => issue.severity !== "info");
      expect(serious).toHaveLength(5);
    }
  });

  test("sources roughly two thirds of the vital events before 1900", () => {
    const { snapshot } = fixture;
    const limit = jdnOf(1900);
    let all = 0;
    let cited = 0;
    for (const event of snapshot.events.values()) {
      const isVital = ["birth", "death", "marriage"].includes(event.type);
      if (isVital && event.dateSortMin !== null && event.dateSortMin < limit) {
        all += 1;
        const links = snapshot.citationLinksByTarget.get(`event:${event.id}`);
        cited += links && links.length > 0 ? 1 : 0;
      }
    }
    expect(cited / all).toBeGreaterThan(0.58);
    expect(cited / all).toBeLessThan(0.72);
    const citations = [...snapshot.citations.values()];
    expect(
      citations.filter((citation) => citation.transcription).length
    ).toBeGreaterThan(300);
    expect(citations.every((citation) => citation.page)).toBe(true);
    const types = new Set(
      [...snapshot.sources.values()].map((source) => source.type)
    );
    for (const type of [
      "church_book",
      "civil_register",
      "census",
      "book",
    ] as const) {
      expect(types.has(type)).toBe(true);
    }
  });
});

describe("GEDCOM round trip of the large demo", () => {
  test("exports to GEDCOM 7.0 and imports again", async () => {
    const { snapshot } = fixture;
    const exported = exportGedcom(snapshot, { version: "7.0" });
    const store = await openTestStore();
    const report = await importGedcom({ store }, exported.bytes);
    const imported = await store.snapshot();
    expect(report.version).toBe("7.0");
    expect(imported.persons.size).toBe(snapshot.persons.size);
    expect(imported.families.size).toBe(snapshot.families.size);
    expect(imported.events.size).toBe(snapshot.events.size);
    expect(imported.citations.size).toBe(snapshot.citations.size);
  });
});
