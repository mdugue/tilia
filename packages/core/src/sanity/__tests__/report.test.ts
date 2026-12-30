import { describe, expect, test } from "bun:test";

import {
  checkPerson,
  formatSanityIssue,
  runSanityChecks,
  SANITY_CODES,
  SANITY_SEVERITIES,
  sanityCodeLabel,
} from "..";
import type { SanityIssue, SanityOptions } from "..";
import { createTree, inYear, jdn } from "../../kinship/__tests__/fixture";
import { allIds, idsOf, QUIET, TODAY } from "./helpers";

const NOW: SanityOptions = { todayJdn: TODAY };
const SOURCES: SanityOptions = { ...QUIET, includeMissingSources: true };
const DUPLICATES: SanityOptions = { ...QUIET, includeDuplicates: true };

const isDuplicate = ({ code }: SanityIssue): boolean =>
  code === "duplicate_candidate";

/** A deliberately broken family that triggers many different rules. */
const messyTree = () =>
  createTree()
    .person("anna", "F", { given: "Anna", surname: "Meier" })
    .person("anna2", "F", { given: "Anna", surname: "Meier" })
    .person("karl", "M", { given: "Karl", surname: "Meier" })
    .person("otto", "M", { given: "Otto", surname: "Meier" })
    .person("ida", "F", { given: "Ida", surname: "Meier" })
    .person("nameless", "U")
    .person("loop1", "M", { given: "Lutz", surname: "Kreis" })
    .person("loop2", "M", { given: "Lars", surname: "Kreis" })
    .family("f", ["karl", "anna"])
    .child("f", "otto")
    .child("f", "ida")
    .child("f", "nameless")
    .family("l1", ["loop1"], "unknown")
    .child("l1", "loop2")
    .family("l2", ["loop2"], "unknown")
    .child("l2", "loop1")
    .event({
      date: jdn(1850, 3, 1),
      id: "b-anna",
      personId: "anna",
      type: "birth",
    })
    .event({
      date: jdn(1900, 1, 1),
      id: "d-anna",
      personId: "anna",
      type: "death",
    })
    .event({ date: inYear(1851), personId: "anna2", type: "birth" })
    .event({ date: jdn(1900, 1, 1), personId: "anna2", type: "death" })
    .event({ date: jdn(1800, 1, 1), personId: "karl", type: "birth" })
    .event({ date: jdn(1870, 1, 1), personId: "karl", type: "death" })
    .event({ date: jdn(1862, 5, 1), familyId: "f", id: "m", type: "marriage" })
    .event({ date: jdn(1869, 1, 1), personId: "otto", type: "birth" })
    .event({ date: jdn(1869, 6, 1), personId: "ida", type: "birth" })
    .event({ date: jdn(1950, 1, 1), personId: "otto", type: "death" })
    .event({ date: jdn(1950, 1, 1), personId: "ida", type: "death" })
    .event({ date: jdn(1700, 1, 1), personId: "nameless", type: "birth" })
    .cite("person", "anna")
    .cite("event", "b-anna");

const nearMiss = (
  other: { given: string; surname: string },
  sex: "M" | "F" | "U",
  year: number | null
) => {
  const tree = createTree()
    .person("a", "F", { given: "Anna", surname: "Meier" })
    .person("b", sex, other)
    .event({ date: jdn(1850, 3, 1), personId: "a", type: "birth" });
  if (year !== null) {
    tree.event({ date: jdn(year, 3, 1), personId: "b", type: "birth" });
  }
  return idsOf(tree.build(), "duplicate_candidate", DUPLICATES);
};

const sourcedBy = (kind: "name" | "event" | "source", targetId: string) =>
  idsOf(
    createTree()
      .person("p", "F", { given: "Anna", surname: "Meier" })
      .person("q", "M")
      .family("f", ["p", "q"])
      .event({ id: "occ", personId: "p", type: "occupation" })
      .event({ familyId: "f", id: "m", type: "marriage" })
      .cite(kind, targetId)
      .build(),
    "no_sources",
    SOURCES
  );

const pairOf = (tree: ReturnType<typeof createTree>) =>
  idsOf(tree.build(), "duplicate_candidate", DUPLICATES);

describe("duplicates", () => {
  test("same name keys and birth years within two years", () => {
    const tree = messyTree().build();
    const issue = runSanityChecks(tree, DUPLICATES).find(
      (candidate) => candidate.code === "duplicate_candidate"
    );
    expect(issue).toMatchObject({
      id: "duplicate_candidate:anna:anna2",
      params: {
        birthFrom: 1850,
        birthTo: 1850,
        otherBirthFrom: 1851,
        otherBirthTo: 1851,
      },
      personIds: ["anna", "anna2"],
      severity: "info",
    });
    expect(idsOf(tree, "duplicate_candidate", QUIET)).toEqual([]);
  });

  test("numbers in the same list tell two persons apart", () => {
    const BOOK = "Familienbuch";
    const numbered = (a: string | null, b: string | null, type = BOOK) => {
      const tree = createTree()
        .person("a", "M", { given: "Alois", surname: "Huber" })
        .person("b", "M", { given: "Alois", surname: "Huber" })
        .event({ date: inYear(1883), personId: "a", type: "birth" })
        .event({ date: jdn(1884, 9, 23), personId: "b", type: "birth" })
        .build();
      for (const [id, value, listType] of [
        ["a", a, BOOK],
        ["b", b, type],
      ] as const) {
        const person = tree.persons.get(id);
        if (person && value !== null) {
          person.extensions = [
            {
              children: [{ tag: "TYPE", value: listType }],
              tag: "REFN",
              value,
            },
          ];
        }
      }
      return idsOf(tree, "duplicate_candidate", DUPLICATES);
    };
    expect(numbered("203", "213")).toEqual([]);
    expect(numbered("203", "203")).toEqual(["duplicate_candidate:a:b"]);
    expect(numbered("203", null)).toEqual(["duplicate_candidate:a:b"]);
    expect(numbered("203", "213", "Ahnentafel")).toEqual([
      "duplicate_candidate:a:b",
    ]);
  });

  test("a birth that leaves years open is named by its span", () => {
    const tree = createTree()
      .person("a", "M", { given: "Alois", surname: "Huber" })
      .person("b", "M", { given: "Alois", surname: "Huber" })
      .event({
        date: { max: jdn(1885, 12, 31), min: jdn(1883, 1, 1) },
        personId: "a",
        type: "birth",
      })
      .event({ date: jdn(1884, 9, 23), personId: "b", type: "birth" })
      .build();
    const issue = runSanityChecks(tree, DUPLICATES).find(
      (candidate) => candidate.code === "duplicate_candidate"
    );
    expect(issue && formatSanityIssue(issue, tree, "de").detail).toBe(
      "Alois Huber (geboren 1883/85) und Alois Huber (geboren 1884) könnten dieselbe Person sein."
    );
  });

  test("near misses", () => {
    const same = { given: "Anna", surname: "Meier" };
    expect(nearMiss(same, "F", 1852)).toEqual(["duplicate_candidate:a:b"]);
    expect(nearMiss(same, "U", 1848)).toEqual(["duplicate_candidate:a:b"]);
    expect(nearMiss(same, "F", 1853)).toEqual([]);
    expect(nearMiss(same, "M", 1850)).toEqual([]);
    expect(nearMiss(same, "F", null)).toEqual(["duplicate_candidate:a:b"]);
    expect(nearMiss(same, "M", null)).toEqual([]);
    expect(nearMiss({ given: "Berta", surname: "Meier" }, "F", 1850)).toEqual(
      []
    );
    expect(nearMiss({ given: "Anna", surname: "Schulz" }, "F", 1850)).toEqual(
      []
    );
  });

  test("a missing birth is named, and the only namesake is a hint", () => {
    const tree = createTree()
      .person("a", "M", { given: "Alois", surname: "Huber" })
      .person("b", "M", { given: "Alois", surname: "Huber" })
      .event({ date: jdn(1884, 9, 23), personId: "b", type: "birth" })
      .build();
    const issue = runSanityChecks(tree, DUPLICATES).find(
      (candidate) => candidate.code === "duplicate_candidate"
    );
    expect(issue && formatSanityIssue(issue, tree, "de").detail).toBe(
      "Alois Huber (Geburt nicht bekannt) und Alois Huber (geboren 1884) könnten dieselbe Person sein."
    );
  });

  test("without a birth, dates and descent tell namesakes apart", () => {
    const huber = { given: "Alois", surname: "Huber" };
    const two = () =>
      createTree().person("a", "M", huber).person("b", "M", huber);
    // Dead before the other was born.
    expect(
      pairOf(
        two()
          .event({ date: inYear(1850), personId: "a", type: "death" })
          .event({ date: inYear(1851), personId: "b", type: "birth" })
      )
    ).toEqual([]);
    // A father of children born generations earlier.
    expect(
      pairOf(
        two()
          .person("c", "F", { given: "Eva", surname: "Huber" })
          .family("f", ["a"])
          .child("f", "c")
          .event({ date: inYear(1750), personId: "c", type: "birth" })
          .event({ date: inYear(1884), personId: "b", type: "birth" })
      )
    ).toEqual([]);
    // Grandfather and grandson.
    expect(
      pairOf(
        two()
          .person("c", "M", { given: "Karl", surname: "Huber" })
          .family("f", ["a"])
          .child("f", "c")
          .family("g", ["c"])
          .child("g", "b")
      )
    ).toEqual([]);
  });

  test("among several namesakes a relative of the same name decides", () => {
    const huber = { given: "Alois", surname: "Huber" };
    const eva = { given: "Eva", surname: "Lang" };
    const tree = createTree()
      .person("a", "M", huber)
      .person("b", "M", huber)
      .person("c", "M", huber)
      .person("evaA", "F", eva)
      .person("evaB", "F", eva)
      .family("f", ["a", "evaA"])
      .family("g", ["b", "evaB"])
      .build();
    expect(idsOf(tree, "duplicate_candidate", DUPLICATES)).toEqual([
      "duplicate_candidate:a:b",
      "duplicate_candidate:evaA:evaB",
    ]);
  });

  test("a recorded change of the gender entry lets the sexes differ", () => {
    const tree = createTree()
      .person("a", "F", { given: "Anna", surname: "Meier" })
      .person("b", "M", { given: "Anna", surname: "Meier" })
      .event({ date: jdn(1850, 3, 1), personId: "a", type: "birth" })
      .event({ date: jdn(1850, 3, 1), personId: "b", type: "birth" })
      .event({ date: jdn(1880, 1, 1), personId: "b", type: "gender_change" })
      .build();
    expect(idsOf(tree, "duplicate_candidate", DUPLICATES)).toEqual([
      "duplicate_candidate:a:b",
    ]);
  });
});

describe("sources", () => {
  test("no_sources and event_no_source", () => {
    const tree = messyTree().build();
    expect(idsOf(tree, "no_sources", SOURCES)).toEqual([
      "no_sources:loop2",
      "no_sources:loop1",
      "no_sources:anna2",
      "no_sources:ida",
      "no_sources:karl",
      "no_sources:otto",
      "no_sources:nameless",
    ]);
    // Anna is sourced; her death and her marriage are not.
    const events = runSanityChecks(tree, SOURCES).filter(
      (issue) => issue.code === "event_no_source"
    );
    expect(events.map((issue) => issue.id)).toEqual([
      "event_no_source:anna:d-anna",
      "event_no_source:karl:anna:m",
    ]);
    expect(events[1]).toMatchObject({
      eventId: "m",
      familyId: "f",
      params: { eventType: "marriage" },
    });
    expect(idsOf(tree, "no_sources", QUIET)).toEqual([]);
    expect(idsOf(tree, "event_no_source", QUIET)).toEqual([]);
  });

  test("a citation on a name, an event or a family event counts", () => {
    expect(sourcedBy("name", "name-p")).toEqual(["no_sources:q"]);
    expect(sourcedBy("event", "occ")).toEqual(["no_sources:q"]);
    expect(sourcedBy("event", "m")).toEqual([]);
    expect(sourcedBy("source", "unrelated")).toEqual([
      "no_sources:p",
      "no_sources:q",
    ]);
  });
});

describe("cycles", () => {
  test("cycle_in_ancestry flags exactly the persons on a cycle", () => {
    const tree = createTree()
      .person("root", "M")
      .person("a", "M")
      .person("b", "M")
      .person("c", "M")
      .person("below", "F")
      .family("f0", ["root"])
      .child("f0", "a")
      .family("fa", ["a"])
      .child("fa", "b")
      .family("fb", ["b"])
      .child("fb", "c")
      .child("fb", "below")
      .family("fc", ["c"])
      .child("fc", "a")
      .build();
    expect(allIds(tree)).toEqual([
      "cycle_in_ancestry:a",
      "cycle_in_ancestry:b",
      "cycle_in_ancestry:c",
    ]);
    expect(checkPerson(tree, "b", QUIET).map((issue) => issue.id)).toEqual([
      "cycle_in_ancestry:b",
    ]);
    expect(checkPerson(tree, "below", QUIET)).toEqual([]);
    expect(checkPerson(tree, "root", QUIET)).toEqual([]);
  });

  test("implex without a cycle is fine", () => {
    const tree = createTree()
      .person("top", "M")
      .person("x", "M")
      .person("y", "F")
      .person("kid")
      .family("t", ["top"])
      .child("t", "x")
      .child("t", "y")
      .family("f", ["x", "y"])
      .child("f", "kid")
      .build();
    expect(allIds(tree)).toEqual([]);
  });
});

describe("report", () => {
  test("sorted by severity, then code, then name; ids are stable", () => {
    const first = runSanityChecks(messyTree().build(), NOW);
    const second = runSanityChecks(messyTree().build(), NOW);
    expect(first.map((issue) => issue.id)).toEqual(
      second.map((issue) => issue.id)
    );
    expect(first.map((issue) => issue.id)).toEqual([
      "cycle_in_ancestry:loop2",
      "cycle_in_ancestry:loop1",
      "child_before_parent_birth:nameless:anna",
      "child_before_parent_birth:nameless:karl",
      "marriage_too_young:anna:m",
      "sibling_too_close:ida:otto:anna",
      "probably_dead_no_death:nameless",
      "partner_age_gap:karl:anna",
      "duplicate_candidate:anna:anna2",
      "no_sources:loop2",
      "no_sources:loop1",
      "no_sources:anna2",
      "no_sources:ida",
      "no_sources:karl",
      "no_sources:otto",
      "no_sources:nameless",
      "event_no_source:anna:d-anna",
      "event_no_source:karl:anna:m",
    ]);
    const ranks = first.map((issue) =>
      ["error", "warning", "info"].indexOf(issue.severity)
    );
    expect(ranks).toEqual(ranks.toSorted((a, b) => a - b));
    expect(new Set(first.map((issue) => issue.id)).size).toBe(first.length);
  });

  test("checkPerson equals the full run filtered by person", () => {
    const tree = messyTree().build();
    const full = runSanityChecks(tree, NOW);
    for (const personId of tree.persons.keys()) {
      expect(checkPerson(tree, personId, NOW)).toEqual(
        full.filter((issue) => issue.personIds.includes(personId))
      );
    }
    expect(checkPerson(tree, "nobody", NOW)).toEqual([]);
  });

  test("checkPerson counts the namesakes of whom it compares, too", () => {
    // "open" fits both others, who lived too far apart to be one: no one is
    // the only match of the other, though "early" has one candidate only.
    const tree = createTree()
      .person("open", "F", { given: "Anna", surname: "Meier" })
      .person("early", "F", { given: "Anna", surname: "Meier" })
      .person("late", "F", { given: "Anna", surname: "Meier" })
      .event({ date: inYear(1700), personId: "early", type: "birth" })
      .event({ date: inYear(1900), personId: "late", type: "birth" })
      .build();
    for (const personId of ["open", "early", "late"]) {
      expect(
        checkPerson(tree, personId, DUPLICATES).filter(isDuplicate)
      ).toEqual([]);
    }
    expect(runSanityChecks(tree, DUPLICATES).filter(isDuplicate)).toEqual([]);
  });

  test("codes, severities and labels are complete", () => {
    expect(new Set(SANITY_CODES).size).toBe(SANITY_CODES.length);
    expect(Object.keys(SANITY_SEVERITIES).toSorted()).toEqual(
      SANITY_CODES.toSorted()
    );
    for (const code of SANITY_CODES) {
      expect(sanityCodeLabel(code, "de")).not.toBe("");
      expect(sanityCodeLabel(code, "en")).not.toBe("");
    }
    expect(sanityCodeLabel("marriage_too_young", "de")).toBe(
      "Sehr frühe Heirat"
    );
    expect(sanityCodeLabel("no_sources", "en")).toBe("No citations yet");
  });
});

describe("formatSanityIssue", () => {
  const tree = messyTree().build();
  const issues = runSanityChecks(tree, NOW);
  const text = (id: string, locale: "de" | "en") => {
    const issue = issues.find((candidate) => candidate.id === id);
    return issue ? formatSanityIssue(issue, tree, locale) : null;
  };

  test("German", () => {
    expect(text("marriage_too_young:anna:m", "de")).toEqual({
      detail: "Anna Meier war bei der Heirat etwa 12 Jahre alt (Grenzwert 14).",
      title: "Heirat mit 12 Jahren",
    });
    expect(text("child_before_parent_birth:nameless:karl", "de")).toEqual({
      detail:
        "Person ohne Namen (geboren 1700) ist älter als der Elternteil Karl Meier (geboren 1800).",
      title: "Kind älter als Elternteil",
    });
    expect(text("sibling_too_close:ida:otto:anna", "de")).toEqual({
      detail:
        "Ida Meier und Otto Meier haben dieselbe Mutter (Anna Meier), ihre Geburten liegen aber höchstens 151 Tage auseinander.",
      title: "Geburten dicht nacheinander",
    });
    expect(text("partner_age_gap:karl:anna", "de")).toEqual({
      detail: "Karl Meier ist mindestens 50 Jahre älter als Anna Meier.",
      title: "Altersunterschied von 50 Jahren",
    });
    expect(text("event_no_source:karl:anna:m", "de")).toEqual({
      detail: "Heirat von Karl Meier und Anna Meier hat noch keinen Beleg.",
      title: "Heirat ohne Beleg",
    });
    expect(text("duplicate_candidate:anna:anna2", "de")).toEqual({
      detail:
        "Anna Meier (geboren 1850) und Anna Meier (geboren 1851) könnten dieselbe Person sein.",
      title: "Mögliches Duplikat",
    });
    expect(text("cycle_in_ancestry:loop1", "de")).toEqual({
      detail: "Lutz Kreis taucht unter den eigenen Vorfahren auf.",
      title: "Abstammung im Kreis",
    });
  });

  test("English", () => {
    expect(text("marriage_too_young:anna:m", "en")).toEqual({
      detail:
        "Anna Meier was about 12 years old at the marriage (threshold 14).",
      title: "Married at 12",
    });
    expect(text("probably_dead_no_death:nameless", "en")).toEqual({
      detail:
        "Unnamed person was born in 1700 and would be at least 326 years old today. No death is recorded.",
      title: "Probably deceased",
    });
    expect(text("no_sources:karl", "en")).toEqual({
      detail: "No citation is linked to Karl Meier yet.",
      title: "No citations yet",
    });
    expect(text("event_no_source:anna:d-anna", "en")).toEqual({
      detail: "Death of Anna Meier has no citation yet.",
      title: "Death without citation",
    });
  });

  test("a year before Christ is the one that was entered", () => {
    const early = createTree()
      .person("gaius", "M", { given: "Gaius" })
      .event({ date: "10 BCE", personId: "gaius", type: "birth" })
      .event({ date: "44 BCE", personId: "gaius", type: "death" })
      .build();
    const [issue] = checkPerson(early, "gaius", NOW);
    expect(issue && formatSanityIssue(issue, early, "de").detail).toBe(
      "Für Gaius ist die Geburt 10 v. Chr. eingetragen, der Tod aber schon 44 v. Chr."
    );
  });

  test("every code renders in both locales without placeholders", () => {
    for (const code of SANITY_CODES) {
      for (const locale of ["de", "en"] as const) {
        const message = formatSanityIssue(
          {
            code,
            id: code,
            params: { age: 1, days: 1, eventType: "census", years: 1 },
            personIds: ["anna", "karl", "otto"],
            severity: SANITY_SEVERITIES[code],
          },
          tree,
          locale
        );
        const combined = `${message.title} ${message.detail}`;
        expect(message.title).not.toBe("");
        expect(message.detail.endsWith(".")).toBe(true);
        expect(combined).not.toContain("undefined");
        expect(combined).not.toContain("NaN");
      }
    }
  });

  test("singular forms", () => {
    const issue = {
      code: "marriage_too_young",
      id: "x",
      params: { age: 1, limit: 14 },
      personIds: ["anna"],
      severity: "warning",
    } as const;
    expect(
      formatSanityIssue({ ...issue, personIds: ["anna"] }, tree, "de")
    ).toEqual({
      detail: "Anna Meier war bei der Heirat etwa 1 Jahr alt (Grenzwert 14).",
      title: "Heirat mit 1 Jahr",
    });
  });
});

describe("performance", () => {
  test("5,000 persons in well under a second", () => {
    const tree = createTree();
    const families = 1000;
    const start = jdn(1700, 1, 1);
    for (let index = 0; index < families; index += 1) {
      const born = start + index * 40;
      const ids = [0, 1, 2, 3, 4].map((slot) => `p${index}-${slot}`);
      const [father = "", mother = "", ...kids] = ids;
      tree
        .person(father, "M", { given: "Hans", surname: `Name${index % 50}` })
        .person(mother, "F", { given: "Anna", surname: `Name${index % 50}` })
        .family(`f${index}`, [father, mother])
        .event({ date: born, personId: father, type: "birth" })
        .event({ date: born + 400, personId: mother, type: "birth" })
        .event({ date: born + 9000, familyId: `f${index}`, type: "marriage" });
      for (const [order, kid] of kids.entries()) {
        tree
          .person(kid, order === 0 ? "M" : "F", {
            given: "Kind",
            surname: `Name${index % 50}`,
          })
          .child(`f${index}`, kid)
          .event({
            date: born + 9500 + order * 500,
            personId: kid,
            type: "birth",
          });
      }
      // Chain the generations: the first child heads a later family.
      if (index + 25 < families) {
        tree.child(`f${index}`, `p${index + 25}-0`, "adopted");
      }
    }
    const snapshot = tree.build();
    expect(snapshot.persons.size).toBe(5000);
    const begin = performance.now();
    const issues = runSanityChecks(snapshot, NOW);
    const elapsed = performance.now() - begin;
    expect(issues.length).toBeGreaterThan(5000);
    expect(elapsed).toBeLessThan(1000);
    const single = performance.now();
    checkPerson(snapshot, "p500-0", NOW);
    expect(performance.now() - single).toBeLessThan(100);
  });
});
