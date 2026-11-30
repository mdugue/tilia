import { describe, expect, test } from "bun:test";

import {
  ancestorsOf,
  descendantsOf,
  describeKinship,
  findAllKinships,
  findKinship,
} from "..";
import type { Kinship } from "..";
import { referenceFamily } from "./family";
import { createTree } from "./fixture";

const snapshot = referenceFamily().build();

const label = (toId: string, locale: "de" | "en", fromId = "me"): string => {
  const kinship = findKinship(snapshot, fromId, toId);
  return kinship ? describeKinship(kinship, snapshot, locale) : "—";
};

const shape = (kinship: Kinship | null) =>
  kinship && {
    down: kinship.down,
    half: kinship.half,
    kind: kinship.kind,
    up: kinship.up,
  };

describe("reference family", () => {
  const cases: [toId: string, de: string, en: string][] = [
    ["me", "dieselbe Person", "same person"],
    ["father", "Vater", "father"],
    ["mother", "Mutter", "mother"],
    ["gf", "Großvater", "grandfather"],
    ["ggm", "Urgroßmutter", "great-grandmother"],
    ["son", "Sohn", "son"],
    ["daughter", "Tochter", "daughter"],
    ["grandson", "Enkel", "grandson"],
    ["greatGrandson", "Urenkel", "great-grandson"],
    ["sister", "Schwester", "sister"],
    ["sibling", "Geschwisterteil", "sibling"],
    ["halfBrother", "Halbbruder", "half-brother"],
    ["uncle", "Onkel", "uncle"],
    ["greatUncle", "Großonkel", "great-uncle"],
    ["nephew", "Neffe", "nephew"],
    ["grandNiece", "Großnichte", "grand-niece"],
    ["cousin", "Cousine", "first cousin"],
    ["removedCousin", "Tante 2. Grades", "first cousin once removed"],
    ["cousinChild", "Neffe 2. Grades", "first cousin once removed"],
    ["secondCousin", "Cousin 2. Grades", "second cousin"],
    ["wife", "Ehefrau", "wife"],
    ["wifeFather", "Schwiegervater", "father-in-law"],
    ["wifeMother", "Schwiegermutter", "mother-in-law"],
    ["wifeBrother", "Schwager", "brother-in-law"],
    ["wifeBrotherWife", "Schwippschwägerin", "sister-in-law"],
    ["sisterHusband", "Schwager", "brother-in-law"],
    ["sonWife", "Schwiegertochter", "daughter-in-law"],
    ["grandsonWife", "Schwiegerenkelin", "granddaughter-in-law"],
    ["uncleWife", "Tante (angeheiratet)", "aunt by marriage"],
    ["stepMother", "Stiefmutter", "stepmother"],
    ["stepSister", "Stiefschwester", "stepsister"],
    ["stepSon", "Stiefsohn", "stepson"],
    ["stranger", "—", "—"],
  ];
  test.each(cases)("me -> %s", (toId, de, en) => {
    expect(label(toId, "de")).toBe(de);
    expect(label(toId, "en")).toBe(en);
  });

  test("the reverse direction", () => {
    expect(label("me", "de", "father")).toBe("Sohn");
    expect(label("me", "de", "greatUncle")).toBe("Großneffe");
    expect(label("me", "en", "removedCousin")).toBe(
      "first cousin once removed"
    );
    expect(label("me", "de", "removedCousin")).toBe("Neffe 2. Grades");
    expect(label("me", "de", "stepMother")).toBe("Stiefsohn");
    expect(label("me", "de", "wifeFather")).toBe("Schwiegersohn");
    expect(label("me", "de", "stepSon")).toBe("Stiefvater");
    expect(label("father", "de", "stepMother")).toBe("Partner");
    expect(label("stepMother", "de", "father")).toBe("Partnerin");
  });

  test("shape, apex and path of a cousin relationship", () => {
    const kinship = findKinship(snapshot, "me", "secondCousin");
    expect(shape(kinship)).toEqual({
      down: 3,
      half: false,
      kind: "blood",
      up: 3,
    });
    expect(kinship?.commonAncestorIds).toEqual(["ggf", "ggm"]);
    expect(kinship?.path.map((step) => step.personId)).toEqual([
      "father",
      "gf",
      "ggf",
      "greatUncle",
      "removedCousin",
      "secondCousin",
    ]);
    expect(kinship?.path.map((step) => step.direction)).toEqual([
      "up",
      "up",
      "up",
      "down",
      "down",
      "down",
    ]);
    expect(kinship?.path[0]).toEqual({
      direction: "up",
      familyId: "f-parents",
      personId: "father",
      relation: "biological",
    });
    expect(kinship?.nonBiological).toBe(false);
  });

  test("in-law decomposition flags and paths", () => {
    const fatherInLaw = findKinship(snapshot, "me", "wifeFather");
    expect(fatherInLaw).toMatchObject({
      down: 0,
      kind: "in-law",
      up: 1,
      viaPartnerOfA: true,
      viaPartnerOfB: false,
    });
    expect(fatherInLaw?.path.map((step) => step.direction)).toEqual([
      "partner",
      "up",
    ]);
    const daughterInLaw = findKinship(snapshot, "me", "sonWife");
    expect(daughterInLaw).toMatchObject({
      down: 1,
      kind: "in-law",
      up: 0,
      viaPartnerOfA: false,
      viaPartnerOfB: true,
    });
    const stepSister = findKinship(snapshot, "me", "stepSister");
    expect(stepSister?.path.map((step) => step.personId)).toEqual([
      "father",
      "stepMother",
      "stepSister",
    ]);
    expect(shape(stepSister)).toEqual({
      down: 1,
      half: false,
      kind: "step",
      up: 1,
    });
  });

  test("half-siblings share exactly one parent", () => {
    const kinship = findKinship(snapshot, "me", "halfBrother");
    expect(kinship?.half).toBe(true);
    expect(kinship?.commonAncestorIds).toEqual(["father"]);
    expect(findKinship(snapshot, "me", "sister")?.half).toBe(false);
  });

  test("unknown ids and unrelated persons yield null", () => {
    expect(findKinship(snapshot, "me", "stranger")).toBeNull();
    expect(findKinship(snapshot, "me", "nobody")).toBeNull();
    expect(findAllKinships(snapshot, "me", "stranger")).toEqual([]);
    expect(findAllKinships(snapshot, "me", "me")).toEqual([]);
  });

  test("maxGenerations bounds the search", () => {
    expect(
      findKinship(snapshot, "me", "secondCousin", { maxGenerations: 2 })
    ).toBeNull();
    expect(
      findKinship(snapshot, "me", "cousin", { maxGenerations: 2 })?.up
    ).toBe(2);
  });

  test("ancestorsOf and descendantsOf", () => {
    const ancestors = ancestorsOf(snapshot, "me");
    expect(ancestors.get("father")).toEqual([1]);
    expect(ancestors.get("ggm")).toEqual([3]);
    expect(ancestors.has("me")).toBe(false);
    expect(ancestors.size).toBe(6);
    expect(ancestorsOf(snapshot, "me", { maxGenerations: 1 }).size).toBe(2);
    const descendants = descendantsOf(snapshot, "ggf");
    expect(descendants.get("me")).toEqual([3]);
    expect(descendants.get("greatGrandson")).toEqual([6]);
    expect(descendants.has("wife")).toBe(false);
  });
});

describe("special constellations", () => {
  test("siblings with a single recorded parent are full siblings", () => {
    const tree = createTree()
      .person("mother", "F")
      .person("a", "M")
      .person("b", "F")
      .family("f", ["mother"])
      .child("f", "a")
      .child("f", "b")
      .build();
    expect(findKinship(tree, "a", "b")?.half).toBe(false);
  });

  test("double first cousins yield two relationships", () => {
    // Two brothers marry two sisters.
    const tree = createTree()
      .person("pgf", "M")
      .person("pgm", "F")
      .person("mgf", "M")
      .person("mgm", "F")
      .person("brother1", "M")
      .person("brother2", "M")
      .person("sister1", "F")
      .person("sister2", "F")
      .person("a", "M")
      .person("b", "F")
      .family("p", ["pgf", "pgm"])
      .child("p", "brother1")
      .child("p", "brother2")
      .family("m", ["mgf", "mgm"])
      .child("m", "sister1")
      .child("m", "sister2")
      .family("f1", ["brother1", "sister1"])
      .child("f1", "a")
      .family("f2", ["brother2", "sister2"])
      .child("f2", "b")
      .build();
    const all = findAllKinships(tree, "a", "b");
    expect(all.map(shape)).toEqual([
      { down: 2, half: false, kind: "blood", up: 2 },
      { down: 2, half: false, kind: "blood", up: 2 },
    ]);
    expect(all.map((kinship) => kinship.commonAncestorIds)).toEqual([
      ["mgf", "mgm"],
      ["pgf", "pgm"],
    ]);
    expect(findKinship(tree, "a", "b")).toEqual(all[0] ?? null);
  });

  test("several relationships are ordered closest first", () => {
    // `old` is both grandfather (via the mother) and great-grandfather.
    const tree = createTree()
      .person("old", "M")
      .person("mother", "F")
      .person("mid", "M")
      .person("father", "M")
      .person("child", "F")
      .family("f1", ["old"])
      .child("f1", "mother")
      .child("f1", "mid")
      .family("f2", ["mid"])
      .child("f2", "father")
      .family("f3", ["father", "mother"])
      .child("f3", "child")
      .build();
    const all = findAllKinships(tree, "child", "old");
    expect(all.map((kinship) => [kinship.up, kinship.down])).toEqual([
      [2, 0],
      [3, 0],
    ]);
    expect(ancestorsOf(tree, "child").get("old")).toEqual([2, 3]);
    expect(descendantsOf(tree, "old").get("child")).toEqual([2, 3]);
    // The parents are spouses and also uncle and niece.
    expect(findKinship(tree, "father", "mother")?.kind).toBe("partner");
    expect(
      findAllKinships(tree, "father", "mother").map((kinship) => [
        kinship.up,
        kinship.down,
      ])
    ).toEqual([[2, 1]]);
  });

  test("adoption alongside biological parents", () => {
    const tree = createTree()
      .person("bioFather", "M")
      .person("bioMother", "F")
      .person("adoptiveFather", "M")
      .person("adoptiveMother", "F")
      .person("adoptiveGrandmother", "F")
      .person("child", "F")
      .person("adoptiveSister", "F")
      .person("adoptiveCousinParent", "M")
      .person("fosterMother", "F")
      .person("guardian", "X")
      .family("bio", ["bioFather", "bioMother"])
      .child("bio", "child")
      .family("ag", ["adoptiveGrandmother"])
      .child("ag", "adoptiveFather")
      .child("ag", "adoptiveCousinParent")
      .family("adoptive", ["adoptiveFather", "adoptiveMother"])
      .child("adoptive", "child", "adopted")
      .child("adoptive", "adoptiveSister")
      .family("foster", ["fosterMother"])
      .child("foster", "child", "foster")
      .family("guard", ["guardian"])
      .child("guard", "child", "guardian")
      .build();
    const text = (fromId: string, toId: string, locale: "de" | "en") => {
      const kinship = findKinship(tree, fromId, toId);
      return kinship ? describeKinship(kinship, tree, locale) : null;
    };
    expect(text("child", "bioFather", "de")).toBe("Vater");
    expect(findKinship(tree, "child", "bioFather")?.nonBiological).toBe(false);
    expect(text("child", "adoptiveFather", "de")).toBe("Adoptivvater");
    expect(text("child", "adoptiveMother", "en")).toBe("adoptive mother");
    expect(findKinship(tree, "child", "adoptiveMother")?.nonBiological).toBe(
      true
    );
    expect(text("adoptiveMother", "child", "de")).toBe("Adoptivtochter");
    expect(text("adoptiveMother", "child", "en")).toBe("adopted daughter");
    expect(text("child", "adoptiveSister", "de")).toBe("Adoptivschwester");
    expect(text("child", "adoptiveSister", "en")).toBe("adoptive sister");
    expect(text("child", "fosterMother", "de")).toBe("Pflegemutter");
    expect(text("child", "fosterMother", "en")).toBe("foster mother");
    expect(text("fosterMother", "child", "en")).toBe("foster daughter");
    expect(text("child", "guardian", "de")).toBe("Vormund");
    expect(text("guardian", "child", "en")).toBe("ward");
    expect(text("child", "adoptiveGrandmother", "de")).toBe(
      "Großmutter (über Adoption)"
    );
    expect(text("child", "adoptiveCousinParent", "en")).toBe(
      "uncle (by adoption)"
    );
    expect(ancestorsOf(tree, "child", { biologicalOnly: true }).size).toBe(2);
    expect(ancestorsOf(tree, "child").size).toBe(7);
    expect(
      descendantsOf(tree, "adoptiveFather", { biologicalOnly: true }).has(
        "child"
      )
    ).toBe(false);
  });

  test("a recorded step link makes a step relationship", () => {
    const tree = createTree()
      .person("mother", "F")
      .person("stepFather", "M")
      .person("stepGrandfather", "M")
      .person("child", "M")
      .person("halfSister", "F")
      .family("sg", ["stepGrandfather"])
      .child("sg", "stepFather")
      .family("f", ["mother", "stepFather"])
      .child("f", "child", "biological", "step")
      .child("f", "halfSister")
      .build();
    const stepFather = findKinship(tree, "child", "stepFather");
    expect(stepFather?.kind).toBe("step");
    expect(stepFather?.nonBiological).toBe(true);
    expect(stepFather && describeKinship(stepFather, tree, "de")).toBe(
      "Stiefvater"
    );
    const grandfather = findKinship(tree, "child", "stepGrandfather");
    expect(grandfather && describeKinship(grandfather, tree, "en")).toBe(
      "step-grandfather"
    );
    // Same family, but only the mother is a biological parent of both.
    const sister = findKinship(tree, "child", "halfSister");
    expect(sister).toMatchObject({
      commonAncestorIds: ["mother"],
      half: true,
      kind: "blood",
      nonBiological: false,
    });
  });

  test("same-sex parents", () => {
    const tree = createTree()
      .person("mum", "F")
      .person("mama", "F")
      .person("kid", "M")
      .person("kid2", "F")
      .family("f", ["mum", "mama"], "civil_union")
      .child("f", "kid")
      .child("f", "kid2")
      .build();
    const mama = findKinship(tree, "kid", "mama");
    expect(mama && describeKinship(mama, tree, "de")).toBe("Mutter");
    expect(findKinship(tree, "kid", "kid2")).toMatchObject({
      commonAncestorIds: ["mama", "mum"],
      half: false,
    });
    const partner = findKinship(tree, "mum", "mama");
    expect(partner && describeKinship(partner, tree, "de")).toBe("Partnerin");
  });

  test("cycles in corrupt data terminate", () => {
    // `a` is the parent of `b`, `b` of `c` and `c` of `a`.
    const tree = createTree()
      .person("a", "M")
      .person("b", "M")
      .person("c", "M")
      .person("d", "F")
      .person("outsider", "F")
      .family("fa", ["a"])
      .child("fa", "b")
      .family("fb", ["b"])
      .child("fb", "c")
      .child("fb", "d")
      .family("fc", ["c"])
      .child("fc", "a")
      .build();
    expect(findKinship(tree, "a", "b")).not.toBeNull();
    expect(findKinship(tree, "d", "a")).not.toBeNull();
    expect(findKinship(tree, "d", "outsider")).toBeNull();
    expect(findAllKinships(tree, "a", "c").length).toBeGreaterThan(0);
    expect(ancestorsOf(tree, "a").has("a")).toBe(true);
    expect(descendantsOf(tree, "a", { maxGenerations: 5 }).size).toBe(4);
  });

  test("a deep, wide pedigree stays fast", () => {
    const generations = 14;
    const tree = createTree().person("p1", "M").person("q1", "F");
    for (let index = 1; index < 2 ** generations; index += 1) {
      tree
        .person(`p${index * 2}`, "M")
        .person(`p${index * 2 + 1}`, "F")
        .family(`f${index}`, [`p${index * 2}`, `p${index * 2 + 1}`])
        .child(`f${index}`, `p${index}`);
    }
    // The father of `q1` is a sibling of `p4`, a grandparent of `p1`.
    tree
      .person("q2", "M")
      .person("q3", "F")
      .family("fq", ["q2", "q3"])
      .child("fq", "q1")
      .child("f4", "q2");
    const deep = tree.build();
    const start = performance.now();
    const kinship = findKinship(deep, "p1", "q1");
    const elapsed = performance.now() - start;
    expect(kinship).toMatchObject({ down: 2, kind: "blood", up: 3 });
    expect(ancestorsOf(deep, "p1").size).toBe(2 ** (generations + 1) - 2);
    expect(elapsed).toBeLessThan(500);
  });
});

describe("findAllKinships on the demo tree", () => {
  test("full siblings below a cousin marriage are siblings only", async () => {
    const { createDemoTree } = await import("../../demo");
    const { openTreeStore } = await import("../../store");
    const { createBunSqliteTestAdapter } = await import("../../testing");
    const { displayName } = await import("../../snapshot");
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await createDemoTree(store);
    const demo = await store.snapshot();
    const idOf = (name: string): string =>
      [...demo.persons.keys()].find((id) => displayName(demo, id) === name) ??
      "";
    const all = findAllKinships(
      demo,
      idOf("Walter Hermann Lindner"),
      idOf("Elsa Marie Lindner")
    );
    expect(all.map((kinship) => [kinship.up, kinship.down])).toEqual([[1, 1]]);
  });
});
