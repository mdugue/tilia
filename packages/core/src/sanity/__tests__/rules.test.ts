import { describe, expect, test } from "bun:test";

import { runSanityChecks } from "..";
import { parseDate } from "../../dates";
import { createTree, inYear, jdn } from "../../kinship/__tests__/fixture";
import type { DateRange } from "../../kinship/__tests__/fixture";
import { EVENT_TYPES } from "../../schema";
import type { EventType } from "../../schema";
import { addEvent, addPerson, openTreeStore } from "../../store";
import { createBunSqliteTestAdapter } from "../../testing";
import { allIds, idsOf, QUIET, TODAY } from "./helpers";

type When = number | DateRange;

/** One person `p` with the given principal events. */
const life = (events: Partial<Record<EventType, When | undefined>>) => {
  const tree = createTree().person("p", "F");
  for (const type of EVENT_TYPES) {
    if (Object.hasOwn(events, type)) {
      tree.event({ date: events[type], id: type, personId: "p", type });
    }
  }
  return tree;
};

/** Parent `parent` (with partner `other`) and child `kid`. */
const parentChild = (
  sex: "M" | "F" | "U",
  parent: { birth?: When; death?: When },
  kidBirth: When,
  relation: "biological" | "adopted" = "biological"
) =>
  createTree()
    .person("parent", sex)
    .person("kid", "U")
    .family("f", ["parent"], "unknown")
    .child("f", "kid", relation)
    .event({ date: parent.birth, personId: "parent", type: "birth" })
    .event({ date: parent.death, id: "pd", personId: "parent", type: "burial" })
    .event({ date: kidBirth, personId: "kid", type: "birth" })
    .build();

/** A couple married on `marriage`; `a` has the given life dates. */
const couple = (a: { birth?: When; death?: When }, marriage: When) =>
  createTree()
    .person("a", "F")
    .person("b", "M")
    .family("f", ["a", "b"])
    .event({ date: a.birth, personId: "a", type: "birth" })
    .event({ date: a.death, personId: "a", type: "death" })
    .event({ date: marriage, familyId: "f", id: "m", type: "marriage" })
    .build();

const threeParents = (thirdRelation: "biological" | "adopted") =>
  createTree()
    .person("a", "M")
    .person("b", "F")
    .person("c", "M")
    .person("kid")
    .family("f1", ["a", "b"])
    .child("f1", "kid")
    .family("f2", ["c", "b"])
    .child("f2", "kid", thirdRelation, "biological")
    .build();

const threeBirths = (second: When, third?: When) =>
  createTree()
    .person("mother", "F")
    .person("first")
    .person("second")
    .person("third")
    .family("f", ["mother"])
    .child("f", "first")
    .child("f", "second")
    .child("f", "third")
    .event({ date: jdn(1850, 1, 1), personId: "first", type: "birth" })
    .event({ date: second, personId: "second", type: "birth" })
    .event({ date: third, personId: "third", type: "birth" })
    .build();

const coupleBornApart = (birthB: When) =>
  createTree()
    .person("a", "F")
    .person("b", "M")
    .family("f", ["a", "b"])
    .event({ date: jdn(1850, 1, 1), personId: "a", type: "birth" })
    .event({ date: jdn(1930, 1, 1), personId: "a", type: "death" })
    .event({ date: birthB, personId: "b", type: "birth" })
    .event({ date: jdn(1890, 1, 1), personId: "b", type: "death" })
    .build();

describe("person rules", () => {
  test("birth_after_death", () => {
    const bad = life({ birth: jdn(1900, 5, 2), death: jdn(1900, 5, 1) });
    expect(allIds(bad.build())).toEqual(["birth_after_death:p"]);
    const sameDay = life({ birth: jdn(1900, 5, 1), death: jdn(1900, 5, 1) });
    expect(allIds(sameDay.build())).toEqual([]);
  });

  test("uncertain dates only trigger when the whole range violates", () => {
    // Born "1900", died 1 May 1900: may well be consistent.
    const overlapping = life({ birth: inYear(1900), death: jdn(1900, 5, 1) });
    expect(allIds(overlapping.build())).toEqual([]);
    const certain = life({ birth: inYear(1901), death: jdn(1900, 5, 1) });
    expect(allIds(certain.build())).toEqual(["birth_after_death:p"]);
    // Undated events never trigger anything.
    const undated = life({ birth: undefined, death: jdn(1900, 5, 1) });
    expect(allIds(undated.build())).toEqual([]);
  });

  test("age_over_limit", () => {
    const old = life({ birth: jdn(1800, 1, 1), death: jdn(1911, 6, 1) });
    const [issue] = runSanityChecks(old.build(), QUIET);
    expect(issue).toMatchObject({
      code: "age_over_limit",
      params: { age: 111, limit: 110 },
      severity: "warning",
    });
    const fine = life({ birth: jdn(1800, 1, 1), death: jdn(1909, 12, 31) });
    expect(allIds(fine.build())).toEqual([]);
    // "1800" to "1910": at least 109 years, so no finding.
    const vague = life({ birth: inYear(1800), death: inYear(1910) });
    expect(allIds(vague.build())).toEqual([]);
    expect(
      idsOf(fine.build(), "age_over_limit", { ...QUIET, maxAge: 100 })
    ).toEqual(["age_over_limit:p"]);
  });

  test("probably_dead_no_death", () => {
    const tree = life({ birth: jdn(1900, 1, 1) }).build();
    const [issue] = runSanityChecks(tree, QUIET);
    expect(issue).toMatchObject({
      code: "probably_dead_no_death",
      params: { age: 126, birthYear: 1900, limit: 110 },
      severity: "info",
    });
    const recent = life({ birth: jdn(1920, 1, 1) }).build();
    expect(allIds(recent)).toEqual([]);
    // An undated burial is enough to know about the death.
    const buried = life({ birth: jdn(1900, 1, 1), burial: undefined });
    expect(allIds(buried.build())).toEqual([]);
    const markedDead = createTree()
      .person("p", "M", { isLiving: false })
      .event({ date: jdn(1900, 1, 1), personId: "p", type: "birth" })
      .build();
    expect(allIds(markedDead)).toEqual([]);
    expect(allIds(recent, { ...QUIET, todayJdn: TODAY + 10 * 366 })).toEqual([
      "probably_dead_no_death:p",
    ]);
  });

  test("event_before_birth and event_after_death", () => {
    const tree = life({
      birth: jdn(1850, 6, 1),
      census: jdn(1921, 1, 1),
      death: jdn(1920, 1, 1),
      occupation: jdn(1850, 5, 31),
      probate: jdn(1921, 1, 1),
      residence: jdn(1850, 6, 1),
    }).build();
    expect(allIds(tree)).toEqual([
      "event_before_birth:p:occupation",
      "event_after_death:p:census",
    ]);
    const [before] = runSanityChecks(tree, QUIET);
    expect(before?.params).toEqual({
      birthYear: 1850,
      eventType: "occupation",
      eventYear: 1850,
    });
    expect(before?.eventId).toBe("occupation");
  });

  test("an open date speaks against nothing on its open side", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const codes = async (death: string, move: string) => {
      await store.write((tx) => {
        const principalId = addPerson(tx, { name: { given: death } });
        const born = parseDate("1910");
        addEvent(tx, { date: born, principalId, type: "birth" });
        addEvent(tx, { date: parseDate(death), principalId, type: "death" });
        addEvent(tx, {
          date: parseDate(move),
          principalId,
          type: "emigration",
        });
      });
      return runSanityChecks(await store.snapshot(), QUIET).map(
        ({ code }) => code
      );
    };
    expect(await codes("nach 1945", "1975")).toEqual([]);
    expect(await codes("vor 1945", "1975")).toEqual(["event_after_death"]);
  });

  test("events of other roles and negated events are ignored", () => {
    const tree = createTree()
      .person("p", "M")
      .event({ date: jdn(1850, 1, 1), personId: "p", type: "birth" })
      .event({
        date: jdn(1840, 1, 1),
        personId: "p",
        role: "witness",
        type: "marriage",
      })
      .event({
        date: jdn(1840, 1, 1),
        isNegated: true,
        personId: "p",
        type: "emigration",
      })
      .event({
        date: jdn(1700, 1, 1),
        isNegated: true,
        personId: "p",
        type: "death",
      })
      .build();
    expect(allIds(tree)).toEqual(["probably_dead_no_death:p"]);
  });

  test("baptism_before_birth", () => {
    const bad = life({ baptism: jdn(1850, 5, 30), birth: jdn(1850, 6, 1) });
    const [issue] = runSanityChecks(bad.build(), QUIET);
    expect(issue).toMatchObject({
      code: "baptism_before_birth",
      eventId: "baptism",
      id: "baptism_before_birth:p:baptism",
      params: { days: 2 },
    });
    const sameDay = life({ baptism: jdn(1850, 6, 1), birth: jdn(1850, 6, 1) });
    expect(idsOf(sameDay.build(), "baptism_before_birth")).toEqual([]);
    const vague = life({ baptism: jdn(1850, 5, 30), birth: inYear(1850) });
    expect(idsOf(vague.build(), "baptism_before_birth")).toEqual([]);
  });

  test("burial_before_death", () => {
    const bad = life({
      birth: jdn(1850, 1, 1),
      burial: jdn(1900, 3, 1),
      death: jdn(1900, 3, 4),
    });
    expect(allIds(bad.build())).toEqual(["burial_before_death:p:burial"]);
    const fine = life({
      birth: jdn(1850, 1, 1),
      cremation: jdn(1900, 3, 4),
      death: jdn(1900, 3, 4),
    });
    expect(allIds(fine.build())).toEqual([]);
  });

  test("baptism and burial stand in for birth and death", () => {
    // Baptised 1850, a census in 1840: clearly before any plausible birth.
    const tree = life({
      baptism: jdn(1850, 1, 1),
      burial: jdn(1900, 1, 1),
      census: jdn(1840, 1, 1),
    });
    expect(allIds(tree.build())).toEqual(["event_before_birth:p:census"]);
    // Within the year before the baptism nothing can be said.
    const near = life({ baptism: jdn(1850, 1, 1), census: jdn(1849, 6, 1) });
    expect(idsOf(near.build(), "event_before_birth")).toEqual([]);
  });

  test("too_many_biological_parents", () => {
    const [issue] = runSanityChecks(threeParents("biological"), QUIET);
    expect(issue).toMatchObject({
      code: "too_many_biological_parents",
      params: { count: 3 },
      personIds: ["kid"],
    });
    expect(allIds(threeParents("adopted"))).toEqual([]);
  });
});

describe("parent and child rules", () => {
  test("child_before_parent_birth", () => {
    const bad = parentChild("U", { birth: jdn(1850, 1, 2) }, jdn(1850, 1, 1));
    const [issue] = runSanityChecks(bad, QUIET);
    expect(issue).toMatchObject({
      code: "child_before_parent_birth",
      familyId: "f",
      id: "child_before_parent_birth:kid:parent",
      params: { childYear: 1850, parentYear: 1850 },
      personIds: ["kid", "parent"],
      severity: "error",
    });
    expect(idsOf(bad, "parent_too_young")).toEqual([]);
    const vague = parentChild("U", { birth: inYear(1850) }, inYear(1850));
    expect(idsOf(vague, "child_before_parent_birth")).toEqual([]);
  });

  test("parent_too_young", () => {
    const bad = parentChild("M", { birth: jdn(1850, 1, 1) }, jdn(1862, 12, 1));
    const [issue] = runSanityChecks(bad, QUIET);
    expect(issue).toMatchObject({
      code: "parent_too_young",
      params: { age: 12, limit: 13 },
      personIds: ["parent", "kid"],
    });
    const fine = parentChild("M", { birth: jdn(1850, 1, 1) }, jdn(1863, 1, 2));
    expect(idsOf(fine, "parent_too_young")).toEqual([]);
    // Parent born "1850", child "1862": the parent may have been 13 by then.
    const vague = parentChild("M", { birth: inYear(1850) }, inYear(1863));
    expect(idsOf(vague, "parent_too_young")).toEqual([]);
    expect(
      idsOf(fine, "parent_too_young", { ...QUIET, minParentAge: 16 })
    ).toEqual(["parent_too_young:parent:kid"]);
  });

  test("age rules apply to biological links only", () => {
    const adopted = parentChild(
      "M",
      { birth: jdn(1850, 1, 1) },
      jdn(1840, 1, 1),
      "adopted"
    );
    expect(idsOf(adopted, "child_before_parent_birth")).toEqual([]);
    expect(idsOf(adopted, "parent_too_young")).toEqual([]);
  });

  test("mother_too_old", () => {
    const bad = parentChild("F", { birth: jdn(1800, 1, 1) }, jdn(1856, 6, 1));
    expect(idsOf(bad, "mother_too_old")).toEqual(["mother_too_old:parent:kid"]);
    expect(runSanityChecks(bad, QUIET)[0]?.params).toEqual({
      age: 56,
      limit: 55,
    });
    const fine = parentChild("F", { birth: jdn(1800, 1, 1) }, jdn(1854, 1, 1));
    expect(idsOf(fine, "mother_too_old")).toEqual([]);
    const father = parentChild(
      "M",
      { birth: jdn(1800, 1, 1) },
      jdn(1856, 1, 1)
    );
    expect(idsOf(father, "mother_too_old")).toEqual([]);
    const unknown = parentChild(
      "U",
      { birth: jdn(1700, 1, 1) },
      jdn(1856, 1, 1)
    );
    expect(idsOf(unknown, "mother_too_old")).toEqual([]);
    expect(idsOf(unknown, "father_too_old")).toEqual([]);
  });

  test("father_too_old", () => {
    const bad = parentChild("M", { birth: jdn(1800, 1, 1) }, jdn(1881, 1, 1));
    expect(idsOf(bad, "father_too_old")).toEqual(["father_too_old:parent:kid"]);
    const fine = parentChild("M", { birth: jdn(1800, 1, 1) }, jdn(1879, 1, 1));
    expect(idsOf(fine, "father_too_old")).toEqual([]);
    const vague = parentChild("M", { birth: inYear(1800) }, inYear(1880));
    expect(idsOf(vague, "father_too_old")).toEqual([]);
  });

  test("child_after_mother_death", () => {
    // The death is known from the burial only.
    const bad = parentChild("F", { death: jdn(1880, 3, 1) }, jdn(1880, 3, 2));
    expect(idsOf(bad, "child_after_mother_death")).toEqual([
      "child_after_mother_death:kid:parent",
    ]);
    const sameDay = parentChild(
      "F",
      { death: jdn(1880, 3, 1) },
      jdn(1880, 3, 1)
    );
    expect(idsOf(sameDay, "child_after_mother_death")).toEqual([]);
    const vague = parentChild("F", { death: jdn(1880, 3, 1) }, inYear(1880));
    expect(idsOf(vague, "child_after_mother_death")).toEqual([]);
  });

  test("child_after_father_death allows a posthumous birth", () => {
    const posthumous = parentChild(
      "M",
      { death: jdn(1880, 1, 1) },
      jdn(1880, 9, 15)
    );
    expect(idsOf(posthumous, "child_after_father_death")).toEqual([]);
    const bad = parentChild("M", { death: jdn(1880, 1, 1) }, jdn(1880, 12, 1));
    const issue = runSanityChecks(bad, QUIET).find(
      (candidate) => candidate.code === "child_after_father_death"
    );
    expect(issue).toMatchObject({
      code: "child_after_father_death",
      params: { childYear: 1880, deathYear: 1880 },
      personIds: ["kid", "parent"],
    });
  });

  test("sibling_too_close", () => {
    const bad = threeBirths(jdn(1850, 6, 1));
    const [issue] = runSanityChecks(bad, QUIET);
    expect(issue).toMatchObject({
      code: "sibling_too_close",
      // Both children are of one union: its page shows them side by side.
      familyId: "f",
      id: "sibling_too_close:second:first:mother",
      params: { days: 151 },
      severity: "warning",
    });
    // Twins, also when born around midnight.
    expect(idsOf(threeBirths(jdn(1850, 1, 2)), "sibling_too_close")).toEqual(
      []
    );
    expect(idsOf(threeBirths(jdn(1850, 1, 1)), "sibling_too_close")).toEqual(
      []
    );
    // Ten months later is fine.
    expect(idsOf(threeBirths(jdn(1850, 11, 1)), "sibling_too_close")).toEqual(
      []
    );
    // A year-only date could be anything.
    expect(idsOf(threeBirths(inYear(1850)), "sibling_too_close")).toEqual([]);
    // Only consecutive births are compared.
    expect(
      idsOf(threeBirths(jdn(1851, 1, 1), jdn(1851, 5, 1)), "sibling_too_close")
    ).toEqual(["sibling_too_close:third:second:mother"]);
  });
});

describe("marriage and partner rules", () => {
  test("marriage_too_young", () => {
    const bad = couple({ birth: jdn(1850, 1, 1) }, jdn(1862, 6, 1));
    const [issue] = runSanityChecks(bad, QUIET);
    expect(issue).toMatchObject({
      code: "marriage_too_young",
      eventId: "m",
      familyId: "f",
      id: "marriage_too_young:a:m",
      params: { age: 12, limit: 14 },
      personIds: ["a"],
    });
    const fine = couple({ birth: jdn(1850, 1, 1) }, jdn(1864, 1, 2));
    expect(idsOf(fine, "marriage_too_young")).toEqual([]);
    // Born "1850", married "1863": 14 in the most favourable reading.
    const vague = couple({ birth: inYear(1850) }, inYear(1864));
    expect(idsOf(vague, "marriage_too_young")).toEqual([]);
    const certain = couple({ birth: inYear(1850) }, inYear(1862));
    expect(idsOf(certain, "marriage_too_young")).toEqual([
      "marriage_too_young:a:m",
    ]);
  });

  test("marriage_before_birth", () => {
    const bad = couple({ birth: jdn(1850, 1, 1) }, jdn(1849, 12, 31));
    expect(allIds(bad)).toEqual(["marriage_before_birth:a:m"]);
    const vague = couple({ birth: inYear(1850) }, jdn(1850, 3, 1));
    expect(idsOf(vague, "marriage_before_birth")).toEqual([]);
  });

  test("marriage_after_death", () => {
    const bad = couple(
      { birth: jdn(1850, 1, 1), death: jdn(1900, 1, 1) },
      jdn(1900, 1, 2)
    );
    expect(allIds(bad)).toEqual(["marriage_after_death:a:m"]);
    const fine = couple(
      { birth: jdn(1850, 1, 1), death: jdn(1900, 1, 1) },
      jdn(1900, 1, 1)
    );
    expect(allIds(fine)).toEqual([]);
  });

  test("other family events are checked against both lives", () => {
    const tree = createTree()
      .person("a", "F")
      .person("b", "M")
      .family("f", ["a", "b"])
      .event({ date: jdn(1850, 1, 1), personId: "a", type: "birth" })
      .event({ date: jdn(1900, 1, 1), personId: "a", type: "death" })
      .event({ date: jdn(1905, 1, 1), familyId: "f", id: "d", type: "divorce" })
      .build();
    expect(allIds(tree)).toEqual(["event_after_death:a:d"]);
  });

  test("partner_age_gap", () => {
    const [issue] = runSanityChecks(coupleBornApart(jdn(1815, 1, 1)), QUIET);
    expect(issue).toMatchObject({
      code: "partner_age_gap",
      familyId: "f",
      params: { limit: 30, years: 35 },
      personIds: ["b", "a"],
      severity: "info",
    });
    expect(allIds(coupleBornApart(jdn(1821, 1, 1)))).toEqual([]);
    expect(allIds(coupleBornApart(inYear(1820)))).toEqual([]);
    expect(
      allIds(coupleBornApart(jdn(1821, 1, 1)), {
        ...QUIET,
        maxPartnerAgeGap: 20,
      })
    ).toEqual(["partner_age_gap:b:a"]);
  });
});
