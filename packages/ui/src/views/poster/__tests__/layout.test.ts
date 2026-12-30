import { beforeAll, expect, test } from "bun:test";

import {
  childrenOf,
  createLargeDemoTree,
  displayName,
  isBiological,
  loadSnapshot,
  openTreeStore,
  parentsOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { POSTER_THEMES } from "../art";
import type { ArtWords } from "../art-words";
import { artWordsData } from "../art-words";
import { comfortableReach, degreesFrom } from "../cut";
import type { Mark } from "../draw/marks";
import type { FanForm } from "../fan";
import type { PosterKind, PosterPart } from "../kinds";
import {
  boxName,
  BOX_WIDTH,
  layoutPoster,
  nameIn,
  TREE_FORMS,
} from "../layout";
import type { PosterBox, PosterOptions, TreeForm } from "../layout";
import { fitPapers, recommendedPaper } from "../paper";
import { TimelineArt } from "../timeline-art";
import { clearOfBoxes } from "../tree-art";
import { treeOf } from "./family-tree";
import type { TestFamily } from "./family-tree";
import { WORDS } from "./words";

/** Everyone the tree holds, as before the switches came. */
const ALL_IN = {
  formerPartners: true,
  infants: true,
  stepChildren: true,
  unnamed: true,
};

let snapshot: TreeSnapshot;
let home = "";
/** A great-great-grandparent of the home person: someone with descendants. */
let elder = "";

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createLargeDemoTree(store, {});
  snapshot = await loadSnapshot(store.db);
  home = homePersonId;
  elder = homePersonId;
  for (let step = 0; step < 4; step += 1) {
    elder = parentsOf(snapshot, elder)[0]?.parentId ?? elder;
  }
}, 60_000);

const posterOf = (
  of: TreeSnapshot,
  kind: PosterKind,
  part: PosterPart,
  rootId: string,
  generations = 4,
  more: Partial<PosterOptions> = {}
) =>
  layoutPoster(of, {
    arrangement: "fill",
    colouring: "origin",
    gone: new Set<string>(),
    reach: null,
    umfeld: false,
    fanForm: "centred",
    across: false,
    include: ALL_IN,
    livingYears: true,
    siblings: "none",
    otherParents: false,
    treeForm: "classic" as const,
    descent: "father",
    families: false,
    emptyFields: false,
    generations,
    kind,
    legend: true,
    part,
    period: "auto",
    rootId,
    words: WORDS,
    ...more,
  });

const poster = (
  kind: PosterKind,
  part: PosterPart,
  rootId: string,
  generations?: number,
  more?: Partial<PosterOptions>
) => posterOf(snapshot, kind, part, rootId, generations, more);

test("everyone stands on a tree once, in a colour, on a sheet shaped like paper", () => {
  const layout = poster("tree", "everyone", home);
  expect(layout.shown).toBe(snapshot.persons.size);
  // Side by side, the trees of 3,000 persons made a strip 100 m wide.
  const ratio = layout.width / layout.height;
  expect(ratio).toBeGreaterThan(0.5);
  expect(ratio).toBeLessThan(2);
  const drawn = layout.boxes.flatMap((box) => [box.personId, ...box.partners]);
  expect(drawn).toHaveLength(snapshot.persons.size);
  expect(new Set(drawn).size).toBe(snapshot.persons.size);
  expect(layout.lines.every(({ hue }) => hue !== null)).toBe(true);
  expect(new Set(layout.boxes.map((box) => box.hue)).size).toBeGreaterThan(10);
  expect(layout.groups.length).toBeGreaterThan(10);
  const fit = recommendedPaper(
    fitPapers(layout.width, layout.height, layout.nameSizes)
  );
  expect(fit?.readability).toBe("good");
  expect((fit?.width ?? 0) / (fit?.height ?? 1)).toBeLessThan(2);
});

test("many small families that nothing joins still fill a sheet", async () => {
  const many = await treeOf(
    Array.from({ length: 50 }, (_, index) => [
      [`Vater${index}`, `Mutter${index}`],
      [1, 2, 3].map((child) => `Kind${index}-${child}`),
    ])
  );
  const { height, shown, width } = posterOf(many, "tree", "everyone", "", 4);
  expect(shown).toBe(250);
  expect(width / height).toBeGreaterThan(0.4);
  expect(width / height).toBeLessThan(2.5);
});

test("with the years of the living off, the margin does not tell them either", async () => {
  const living = await treeOf(
    [
      [["Alois"], ["Berta"]],
      [["Berta"], ["Carl"]],
      [["Carl"], ["Dora"]],
    ],
    { Alois: 1840, Berta: 1870, Carl: 1900, Dora: 2015 }
  );
  const labels = (livingYears: boolean) =>
    posterOf(living, "tree", "everyone", "", 4, { livingYears }).rows?.map(
      ({ label }) => label
    );
  expect(labels(true)).toContain("Around 2020");
  expect(labels(false)).toContain("Around 1840");
  expect(labels(false)).not.toContain("Around 2020");
});

test("the legend of everyone names only colours that are drawn", () => {
  const layout = poster("tree", "everyone", home, 4, { colouring: "stem" });
  const drawn = new Set(layout.boxes.map((box) => box.hue));
  expect(layout.groups.filter(({ group }) => !drawn.has(group))).toEqual([]);
});

test("ancestors and descendants meet in the person's one box", () => {
  const both = poster("tree", "both", elder);
  const up = poster("tree", "ancestors", elder);
  const down = poster("tree", "descendants", elder);
  const boxes = both.boxes.filter((box) => box.personId === elder);
  expect(boxes).toHaveLength(1);
  expect(both.boxes).toHaveLength(up.boxes.length + down.boxes.length - 1);
});

test("a tree of ancestors takes the grandparents' four colours, a parent the blend of two", () => {
  const tree = poster("tree", "ancestors", home);
  const grandparents = tree.boxes.filter((box) => box.generation === 2);
  expect(grandparents.map((box) => box.hue).toSorted((a, b) => a - b)).toEqual([
    0, 1, 2, 3,
  ]);
  for (const box of tree.boxes.filter((one) => one.generation === 1)) {
    expect(box.pair).toBeDefined();
  }
  expect(tree.boxes.find((box) => box.generation === 0)?.role).toBe("root");
  expect(tree.groups.map((group) => group.label)).toEqual(
    grandparents
      .toSorted((a, b) => a.hue - b.hue)
      .map((box) => `Side ${box.personId}`)
  );
  // Each generation is named beside its row, and the parents' wedding year stands between them.
  expect(tree.rows?.map((row) => row.label)).toEqual([
    "Generation 1",
    "Generation 2",
    "Generation 3",
  ]);
  expect(tree.couples?.length).toBeGreaterThan(0);
  expect(tree.couples?.every((couple) => couple.text?.startsWith("∞ "))).toBe(
    true
  );
});

test("the person's brothers and sisters stand beside them in their row", () => {
  const withSiblings = [...snapshot.childrenByFamily.values()].find(
    (children) => children.length >= 3
  );
  const middle = withSiblings?.[1]?.childId ?? home;
  const tree = poster("tree", "ancestors", middle, 3, { siblings: "full" });
  const root = tree.boxes.find((box) => box.role === "root");
  const siblings = tree.boxes.filter((box) => box.role === "sibling");
  expect(siblings.length).toBeGreaterThanOrEqual(2);
  for (const sibling of siblings) {
    expect(sibling.y).toBe(root?.y ?? -1);
  }
  const without = poster("tree", "ancestors", middle, 3);
  expect(without.boxes.some((box) => box.role === "sibling")).toBe(false);
});

test("the line to a brother or sister leaves the one up to the parents, not one to a child", async () => {
  // One known parent straight above, and children to both sides below.
  const family = await treeOf([
    [["Mutter"], ["Kind", "Schwester"]],
    [["Kind"], ["Anna", "Berta", "Clara"]],
  ]);
  const personOf = (name: string): string =>
    [...family.persons.keys()].find((id) => displayName(family, id) === name) ??
    "";
  const tree = posterOf(family, "tree", "both", personOf("Kind"), 2, {
    siblings: "full",
  });
  const root = tree.boxes.find((box) => box.role === "root");
  const sister = tree.boxes.find((box) => box.role === "sibling");
  const line = tree.lines.find(({ to }) => to === sister?.key);
  expect(line?.points[0]?.[0]).toBeCloseTo(
    (root?.x ?? 0) + (root?.width ?? 0) / 2
  );
  const above = tree.lines.find(
    ({ id }) => line && "line" in line.from && line.from.line === id
  );
  const parent = tree.boxes.find(({ key }) => key === above?.to);
  expect(parent?.personId).toBe(personOf("Mutter"));
});

test("brothers and sisters are born to the person's parents, never step-children", () => {
  const bornTo = (id: string) =>
    new Set(
      parentsOf(snapshot, id)
        .filter((parent) => isBiological(parent.relation))
        .map((parent) => parent.parentId)
    );
  const roots = [...snapshot.familiesByChild.keys()].slice(0, 60);
  for (const rootId of roots) {
    const parents = [...bornTo(rootId)];
    const inRow = (siblings: "full" | "all") =>
      poster("tree", "ancestors", rootId, 2, { siblings }).boxes.filter(
        (box) => box.role === "sibling" && box.generation === 0
      );
    for (const box of inRow("full")) {
      const theirs = bornTo(box.personId);
      expect(parents.every((parent) => theirs.has(parent))).toBe(true);
    }
    for (const box of inRow("all")) {
      const theirs = bornTo(box.personId);
      expect(parents.some((parent) => theirs.has(parent))).toBe(true);
    }
  }
});

test("half-siblings stand further out, on a dashed line from their parent", () => {
  // Someone whose parent had children with someone else too.
  const childWithHalf = [...snapshot.familiesByChild.entries()].find(
    ([, links]) =>
      links.some((link) =>
        (snapshot.partnersByFamily.get(link.familyId) ?? []).some((partner) =>
          (snapshot.familiesByPartner.get(partner.personId) ?? []).some(
            (familyId) =>
              familyId !== link.familyId &&
              (snapshot.childrenByFamily.get(familyId) ?? []).length > 0
          )
        )
      )
  )?.[0];
  expect(childWithHalf).toBeDefined();
  const rootId = childWithHalf ?? home;
  const full = poster("tree", "ancestors", rootId, 3, { siblings: "full" });
  const half = poster("tree", "ancestors", rootId, 3, {
    siblings: "all",
  });
  const count = (layout: typeof full) =>
    layout.boxes.filter((box) => box.role === "sibling").length;
  expect(count(half)).toBeGreaterThan(count(full));
  const dashed = (layout: typeof full) =>
    layout.lines.filter((line) => line.dashed).length;
  expect(dashed(half)).toBe(count(half) - count(full));
  expect(dashed(full)).toBe(0);
  // With their other parents, each other parent stands in the parents' row.
  const withParents = poster("tree", "ancestors", rootId, 3, {
    otherParents: true,
    treeForm: "classic" as const,
    siblings: "all",
  });
  const others = withParents.boxes.filter(
    (box) => box.role === "sibling" && box.generation === 1
  );
  expect(others.length).toBeGreaterThan(0);
});

test("one fan shows ancestors above and descendants below one person", () => {
  const up = poster("fan", "ancestors", elder);
  const down = poster("fan", "descendants", elder);
  const both = poster("fan", "both", elder);
  expect(up.fan?.segments.length).toBeGreaterThan(2);
  expect(down.fan?.segments.length).toBeGreaterThan(2);
  expect(both.fan?.segments).toHaveLength(
    (up.fan?.segments.length ?? 0) + (down.fan?.segments.length ?? 0)
  );
  // Four grandparents give the ancestors their colours.
  expect(up.legend.map((item) => item.group)).toEqual([0, 1, 2, 3]);
  expect(both.shown).toBe(up.shown + down.shown - 1);
  expect(both.nameSizes).toEqual(both.nameSizes.toSorted((a, b) => a - b));
});

test("a deeper fan has smaller names in its outer rings", () => {
  const small = poster("fan", "ancestors", home, 4);
  const large = poster("fan", "ancestors", home, 8);
  expect(large.shown).toBeGreaterThan(small.shown);
  expect(large.nameSizes[0] ?? 0).toBeLessThan(small.nameSizes[0] ?? 0);
  expect(large.width).toBeGreaterThan(small.width);
});

test("on a time axis every child is joined to both parents, mostly close by", () => {
  const { timeline } = poster("timeline", "everyone", home);
  const rowOf = new Map(timeline?.bars.map((bar) => [bar.personId, bar]));
  const joined = new Set(timeline?.links.flatMap((link) => link.children));
  for (const bar of timeline?.bars ?? []) {
    const onAxis = parentsOf(snapshot, bar.personId).some((link) =>
      rowOf.has(link.parentId)
    );
    if (onAxis) {
      expect(joined.has(bar.row)).toBe(true);
    }
  }
  const lengths = (timeline?.links ?? [])
    .flatMap(({ parents, children }) =>
      children.flatMap((row) =>
        parents.map((parent) => Math.abs(row - parent.row))
      )
    )
    .toSorted((a, b) => a - b);
  expect(lengths[Math.floor(lengths.length / 2)] ?? 0).toBeLessThanOrEqual(6);
  // Every child is joined to both parents by a whole line.
  for (const bar of timeline?.bars ?? []) {
    const parents = parentsOf(snapshot, bar.personId).filter(
      (link) => rowOf.has(link.parentId) && isBiological(link.relation)
    );
    const drawn = (timeline?.links ?? [])
      .filter((link) => link.children.includes(bar.row) && link.born === bar.x0)
      .flatMap((link) => link.parents);
    expect(drawn.length).toBeGreaterThanOrEqual(Math.min(parents.length, 2));
  }
});

test("families with children of the same year keep their lines apart", async () => {
  const founders = ["Karl", "Luise"];
  const sons = ["Otto", "Paul", "Emil", "Hugo"];
  const wives = ["Anna", "Martha", "Clara", "Helene"];
  const couples = sons.map((son, index): TestFamily => {
    const wife = wives[index] ?? "";
    return [[son, wife], [1, 2, 3].map((child) => `${son}${child}`)];
  });
  const born: Record<string, number> = { Karl: 1840, Luise: 1840 };
  for (const name of [...sons, ...wives]) {
    born[name] = 1870;
  }
  for (const name of couples.flatMap(([, children]) => children)) {
    born[name] = 1900;
  }
  const tree = await treeOf([[founders, sons], ...couples], born);
  const { timeline } = posterOf(tree, "timeline", "everyone", "");
  const links = timeline?.links ?? [];
  // The children of a couple share one line.
  expect(links).toHaveLength(1 + couples.length);
  const spans = links.map(({ x, parents, children }) => {
    const rows = [...parents.map((parent) => parent.row), ...children];
    return { bottom: Math.max(...rows), top: Math.min(...rows), x };
  });
  let sideBySide = 0;
  for (const [index, one] of spans.entries()) {
    for (const other of spans.slice(index + 1)) {
      if (one.top <= other.bottom && other.top <= one.bottom) {
        sideBySide += 1;
        expect(Math.abs(one.x - other.x)).toBeGreaterThan(0.7);
      }
    }
  }
  expect(sideBySide).toBeGreaterThan(0);
});

/** A mark and all in it, in the order they are drawn. */
const marksIn = (mark: Mark): Mark[] => [
  mark,
  ...mark.children.flatMap((child) =>
    typeof child === "string" ? [] : marksIn(child)
  ),
];

const ART_WORDS: ArtWords = {
  era: (id) => id,
  locale: "de",
  undated: "",
};

/** What the lines of a timeline are drawn as: their paths and their dots. */
const drawnLinks = (tree: TreeSnapshot) => {
  const layout = posterOf(tree, "timeline", "everyone", "");
  const { timeline } = layout;
  if (!timeline) {
    throw new Error("No timeline");
  }
  const art = TimelineArt({
    colours: { ...POSTER_THEMES.night, hues: ["#336699"] },
    eras: artWordsData(ART_WORDS).eras,
    locale: "de",
    measure: WORDS.width,
    timeline,
  });
  const marks = art ? marksIn(art) : [];
  const dots = marks.flatMap((mark) =>
    mark.tag === "circle" ? [mark.props.cx] : []
  );
  const paths = marks.flatMap((mark) =>
    mark.tag === "path" ? [mark.props.d] : []
  );
  return { dots, paths, timeline };
};

test("a line begins at the parent's bar, however the years fall", async () => {
  // A parent drawn no older than the child: the bar begins after the line.
  const late = drawnLinks(
    await treeOf([[["Karl"], ["Otto"]]], { Karl: 1900, Otto: 1900 })
  );
  const karl = late.timeline.bars.find((bar) => bar.text === "Karl");
  expect(late.dots).toEqual([karl?.x0 ?? 0]);
  // A child in the row of a parent whose life is over is joined straight.
  const after = drawnLinks(
    await treeOf([[["Karl"], ["Otto"]]], { Karl: 1800, Otto: 1880 })
  );
  const [father, child] = after.timeline.bars;
  expect(child?.row).toBe(father?.row ?? -1);
  expect(after.dots).toEqual([father?.reach ?? 0]);
  expect(after.paths.join("")).not.toContain("V");
});

test("a timeline following both parents blends every child's colour", () => {
  const byStem = { colouring: "stem" as const, part: "everyone" as const };
  const father = poster("timeline", "everyone", home, 4, byStem).timeline;
  const both = poster("timeline", "everyone", home, 4, {
    ...byStem,
    descent: "both",
  }).timeline;
  expect(father?.bars.some((bar) => bar.pair)).toBe(false);
  const child = both?.bars.find(
    (bar) =>
      parentsOf(snapshot, bar.personId).filter((link) =>
        isBiological(link.relation)
      ).length === 2
  );
  expect(child?.pair).toBeDefined();
  expect(both?.bars.length).toBe(father?.bars.length);
});

test("lives on a time axis share rows where they do not overlap", () => {
  const layout = poster("timeline", "everyone", home);
  const { timeline } = layout;
  expect(timeline).toBeDefined();
  expect((timeline?.bars.length ?? 0) + (timeline?.undated ?? 0)).toBe(
    snapshot.persons.size
  );
  expect(timeline?.rows ?? 0).toBeLessThan(snapshot.persons.size / 3);
  const byRow = new Map<number, { x0: number; x1: number }[]>();
  for (const bar of timeline?.bars ?? []) {
    byRow.set(bar.row, [...(byRow.get(bar.row) ?? []), bar]);
  }
  for (const bars of byRow.values()) {
    const sorted = bars.toSorted((a, b) => a.x0 - b.x0);
    for (const [index, bar] of sorted.entries()) {
      const next = sorted[index + 1];
      if (next) {
        expect(next.x0).toBeGreaterThan(bar.x1);
      }
    }
  }
  expect(timeline?.eras.length).toBeGreaterThan(0);
});

const reachOptions = (reach: number | null) => ({
  arrangement: "fill" as const,
  colouring: "origin" as const,
  gone: new Set<string>(),
  descent: "father" as const,
  families: false,
  emptyFields: false,
  generations: 8,
  kind: "tree" as const,
  legend: true,
  part: "both" as const,
  period: "auto" as const,
  reach,
  umfeld: false,
  fanForm: "centred" as const,
  across: false,
  include: ALL_IN,
  livingYears: true,
  siblings: "none" as const,
  otherParents: false,
  treeForm: "classic" as const,
  rootId: home,
  words: WORDS,
});

test("a reach holds the poster to near relatives and counts the rest", () => {
  const all = layoutPoster(snapshot, reachOptions(null));
  const near = layoutPoster(snapshot, reachOptions(1));
  expect(near.boxes.length).toBeLessThan(all.boxes.length);
  expect(near.left).toBeGreaterThan(0);
  expect(all.left).toBe(0);
});

test("a large family's first poster of everyone holds to the relatives a sheet carries", () => {
  const reach = comfortableReach(snapshot, home);
  const degrees = [...degreesFrom(snapshot, home).values()];
  const within = (most: number) =>
    degrees.filter((degree) => degree <= most).length;
  expect(reach).not.toBeNull();
  expect(reach).toBeGreaterThanOrEqual(3);
  expect(reach).toBeLessThanOrEqual(6);
  // As far as it goes without a crowd; one degree more would be one.
  expect(reach === 3 || within(reach ?? 0) <= 250).toBe(true);
  expect(reach === 6 || within((reach ?? 0) + 1) > 250).toBe(true);
  // A small family, and someone the tree does not know, start with everyone.
  const few = new Map([...snapshot.persons].slice(0, 40));
  expect(comfortableReach({ ...snapshot, persons: few }, home)).toBeNull();
  expect(comfortableReach(snapshot, "nobody")).toBeNull();
});

test("stems and timeline within a reach show no distant relatives", () => {
  // Relatives within two degrees, and whom they married.
  const near = new Set([home]);
  const ring = (ids: string[]) =>
    ids.flatMap((id) => [
      ...parentsOf(snapshot, id).map((link) => link.parentId),
      ...childrenOf(snapshot, id).map((link) => link.childId),
    ]);
  for (const id of ring(ring([home]))) {
    near.add(id);
  }
  for (const id of ring([home])) {
    near.add(id);
  }
  const withPartners = new Set(near);
  for (const id of near) {
    for (const familyId of snapshot.familiesByPartner.get(id) ?? []) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        withPartners.add(partner.personId);
      }
    }
  }
  const stems = layoutPoster(snapshot, {
    ...reachOptions(2),
    kind: "stems",
    part: "everyone",
  });
  expect(stems.shown).toBeLessThanOrEqual(withPartners.size);
  const { timeline } = layoutPoster(snapshot, {
    ...reachOptions(2),
    kind: "timeline",
    part: "everyone",
  });
  for (const bar of timeline?.bars ?? []) {
    expect(withPartners.has(bar.personId)).toBe(true);
  }
});

test("a fan can carry the circle of its person on a ring", () => {
  // Somebody with ties to persons outside the family.
  const [rootId = ""] = snapshot.associationsByPerson.keys();
  const plain = posterOf(snapshot, "fan", "ancestors", rootId);
  const ringed = (gone: readonly string[]) =>
    posterOf(snapshot, "fan", "ancestors", rootId, 4, {
      gone: new Set(gone),
      umfeld: true,
    });
  expect(plain.umfeld).toBeUndefined();
  const { umfeld, width } = ringed([]);
  const around = umfeld?.entries.flatMap(({ personId }) => personId ?? []);
  expect(width).toBeGreaterThan(plain.width);
  expect(umfeld?.radius).toBeGreaterThan(umfeld?.from ?? 0);

  // Whoever is left out by hand is not on the ring either.
  const [first = "", ...others] = around ?? [];
  expect(
    ringed([first]).umfeld?.entries.flatMap(({ personId }) => personId ?? []) ??
      []
  ).toEqual(others);
});

test("the middle of a fan of descendants names every partner", async () => {
  const family = await treeOf([
    [["Adam", "Berta"], ["Dora"]],
    [["Adam", "Carla"], ["Emil"]],
  ]);
  const [adam = ""] = family.persons.keys();
  const centreOf = (part: PosterPart) =>
    posterOf(family, "fan", part, adam).fan?.centre;
  expect(centreOf("descendants")?.partners.map(({ text }) => text)).toEqual([
    "∞1 Berta",
    "∞2 Carla",
  ]);
  expect(centreOf("ancestors")?.partners).toEqual([]);
});

const fanOf = (fanForm: FanForm, generations = 8) =>
  layoutPoster(snapshot, {
    ...reachOptions(null),
    fanForm,
    generations,
    kind: "fan",
    part: "ancestors",
  });

test("a fan held tight is never larger than the circle it would fill", () => {
  const centred = fanOf("centred");
  const tight = fanOf("tight");
  expect(tight.width).toBeLessThanOrEqual(centred.width + 1);
  expect(tight.height).toBeLessThan(centred.height);
  expect(tight.fan?.align).toBe("middle");
});

test("turned or from a corner, the parents still take half the fan each", () => {
  for (const form of ["side", "corner"] as const) {
    const parents = fanOf(form).fan?.segments.filter(
      (segment) => segment.depth === 1
    );
    expect(parents).toHaveLength(2);
    expect(parents?.map((segment) => segment.pair)).toEqual([
      [0, 1],
      [2, 3],
    ]);
    const [father, mother] = parents ?? [];
    expect(father?.sweep).toBeCloseTo(mother?.sweep ?? 0, 6);
  }
});

test("a parent's field mixes the colours of the two sides above it", () => {
  const parents = fanOf("tight").fan?.segments.filter(
    (segment) => segment.depth === 1
  );
  expect(parents?.every((segment) => segment.pair !== undefined)).toBe(true);
});

test("the generations of ancestors are numbered as old charts do", () => {
  expect(fanOf("tight", 4).fan?.marks.map((mark) => mark.label)).toEqual([
    "I",
    "II",
    "III",
  ]);
});

const overlapping = (boxes: readonly PosterBox[]) =>
  boxes.filter((box, index) =>
    boxes
      .slice(index + 1)
      .some(
        (other) =>
          Math.abs(box.x - other.x) < box.width - 0.5 &&
          box.y < other.y + other.height - 0.5 &&
          other.y < box.y + box.height - 0.5
      )
  );

const formed = (treeForm: TreeForm) =>
  layoutPoster(snapshot, { ...reachOptions(null), treeForm });

test("every tree form draws the same people without overlaps", () => {
  const classic = formed("classic");
  const staggered = formed("staggered");
  const sideways = formed("sideways");
  const arc = formed("arc");
  for (const layout of [staggered, sideways, arc]) {
    expect(layout.boxes).toHaveLength(classic.boxes.length);
    expect(overlapping(layout.boxes)).toHaveLength(0);
  }
  // Half rows let a staggered tree be narrower.
  expect(staggered.width).toBeLessThanOrEqual(classic.width);
  // On its side, ancestors stand left of the person, descendants right.
  const root = sideways.boxes.find((box) => box.role === "root");
  for (const box of sideways.boxes) {
    if (box.role === "sibling" || !root) {
      continue;
    }
    if (box.generation > 0) {
      expect(box.x).toBeLessThan(root.x);
    }
    if (box.generation < 0) {
      expect(box.x).toBeGreaterThan(root.x);
    }
  }
});

const gapTo = (box: PosterBox, [x, y]: readonly [number, number]) =>
  Math.hypot(
    Math.max(box.x - x, 0, x - box.x - box.width),
    Math.max(box.y - y, 0, y - box.y - box.height)
  );

test("every tree form stops its lines short of the boxes", () => {
  const touching: string[] = [];
  for (const treeForm of TREE_FORMS) {
    const { lines, boxes } = formed(treeForm);
    for (const { points } of clearOfBoxes(lines, boxes)) {
      for (const end of [points[0], points.at(-1)]) {
        const closest = Math.min(
          ...boxes.map((box) => gapTo(box, end ?? [0, 0]))
        );
        if (closest < 1) {
          touching.push(`${treeForm} ${closest.toFixed(2)}`);
        }
      }
    }
  }
  expect(touching).toEqual([]);
});

test("brothers and sisters hang on the line to their only known parent", async () => {
  const family = await treeOf([[["Mutter"], ["Kind", "Bruder", "Schwester"]]]);
  const [child] =
    [...family.persons.keys()].filter(
      (id) => family.namesByPerson.get(id)?.[0]?.given === "Kind"
    ) ?? [];
  const { lines } = posterOf(family, "tree", "ancestors", child ?? "", 3, {
    siblings: "all",
  });
  const own = lines.find(({ from }) => "boxes" in from);
  const others = lines.filter(({ from }) => "line" in from);
  expect(others).toHaveLength(2);
  for (const { from, points } of others) {
    expect(from).toEqual({ line: own?.id ?? "" });
    // They begin on that line, not a little beside it.
    expect(points[0]?.[0]).toBe(own?.points[0]?.[0] ?? 0);
  }
});

const sum = (counts: Record<string, number> | undefined) =>
  Object.values(counts ?? {}).reduce((total, count) => total + count, 0);

test("who else belongs is counted on the poster as chosen, not in the whole tree", () => {
  const everyone = poster("tree", "everyone", home, 4);
  const near = poster("tree", "everyone", home, 4, { reach: 2 });
  const fewGenerations = poster("tree", "ancestors", home, 2);
  expect(sum(everyone.included)).toBeGreaterThan(0);
  expect(sum(near.included)).toBeLessThan(sum(everyone.included));
  expect(sum(fewGenerations.included)).toBeLessThan(sum(everyone.included));
  // Switched off, a switch still counts whom it would bring on.
  const on = poster("fan", "descendants", elder, 5);
  const off = poster("fan", "descendants", elder, 5, {
    include: { ...ALL_IN, infants: false },
  });
  expect(on.included?.infants).toBeGreaterThan(0);
  expect(off.included?.infants).toBe(on.included?.infants);
  expect(off.shown).toBe(on.shown - (on.included?.infants ?? 0));
  // On a poster of everyone, who is switched off does not stand alone.
  const offEveryone = poster("tree", "everyone", home, 4, {
    include: { ...ALL_IN, infants: false },
  });
  expect(offEveryone.shown).toBe(
    everyone.shown - (everyone.included?.infants ?? 0)
  );
});

test("a wide tree lets its generations move apart, its boxes as they are", () => {
  const layout = poster("tree", "ancestors", home, 6);
  // Left as drawn, the rows stand 37 mm apart: a low strip on its sheet.
  const rows = [...new Set(layout.boxes.map((box) => box.y))].toSorted(
    (a, b) => a - b
  );
  expect((rows[1] ?? 0) - (rows[0] ?? 0)).toBeGreaterThan(60);
  // Lines still end where boxes begin: the gaps grew, not the boxes.
  const tops = new Set(layout.boxes.map((box) => Math.round(box.y * 10)));
  const bottoms = new Set(
    layout.boxes.map((box) => Math.round((box.y + box.height) * 10))
  );
  for (const line of layout.lines) {
    const ends = [line.points[0], line.points.at(-1)].map((point) =>
      Math.round((point?.[1] ?? 0) * 10)
    );
    expect(ends.some((y) => tops.has(y) || bottoms.has(y))).toBe(true);
  }
});

test("a legend under the drawing is counted apart, for the foot of the sheet", () => {
  const tree = poster("tree", "ancestors", home);
  expect(tree.legend.length).toBeGreaterThan(1);
  expect(tree.foot).toBeGreaterThan(0);
  expect(poster("tree", "ancestors", home, 4, { legend: false }).foot).toBe(
    undefined
  );
});

test("the stems leave the places of origin to the legend", () => {
  const stems = poster("stems", "everyone", home);
  expect(stems.sun?.labels).toEqual([]);
  expect(
    poster("stems", "everyone", home, 4, { legend: false }).sun?.labels.length
  ).toBeGreaterThan(0);
});

/** How far a decade runs on a timeline, in mm. */
const perDecade = (ticks: { x: number }[] | undefined) =>
  (ticks?.[1]?.x ?? 0) - (ticks?.[0]?.x ?? 0);

test("a timeline of few lives draws its years closer and stays in shape", () => {
  const parent = parentsOf(snapshot, home)[0]?.parentId ?? home;
  const few = poster("timeline", "descendants", parent).timeline;
  expect(few?.rows).toBeLessThan(12);
  const many = poster("timeline", "everyone", home).timeline;
  expect(perDecade(few?.ticks)).toBeLessThan(perDecade(many?.ticks));
  expect((few?.width ?? 0) / (few?.height ?? 1)).toBeLessThan(4);
});

test("a legend whose entries begin alike says those words once", () => {
  const { legend, footLegend } = poster("fan", "ancestors", home, 4);
  expect(legend.every((entry) => entry.label.startsWith("Side "))).toBe(true);
  expect(footLegend?.[0]).toMatchObject({ label: "Side", lead: true });
  expect(footLegend?.slice(1).map((entry) => entry.label)).toEqual(
    legend.map((entry) => entry.label.slice("Side ".length))
  );
  // Centuries share no first words: the legend stays as it is.
  const born = poster("stems", "everyone", home, 4, { colouring: "born" });
  expect(born.footLegend).toBeUndefined();
});

test("a fan leaves the fields of unknown ancestors empty, inside its rings", () => {
  const without = fanOf("centred");
  const withEmpty = layoutPoster(snapshot, {
    ...reachOptions(null),
    emptyFields: true,
    fanForm: "centred",
    generations: 8,
    kind: "fan",
    part: "ancestors",
  });
  expect(without.fan?.empty).toEqual([]);
  const empty = withEmpty.fan?.empty ?? [];
  expect(empty.length).toBeGreaterThan(0);
  const outermost = Math.max(
    ...(withEmpty.fan?.segments.map((segment) => segment.sector.outer) ?? [])
  );
  for (const sector of empty) {
    expect(sector.outer).toBeLessThanOrEqual(outermost + 1e-6);
    expect(sector.to).toBeGreaterThan(sector.from);
  }
  // Empty fields never make the drawing larger.
  expect(withEmpty.width).toBeCloseTo(without.width, 6);
  expect(withEmpty.height).toBeCloseTo(without.height, 6);
});

test("a life on the time axis carries its years, and one line to its parents", () => {
  const { timeline } = poster("timeline", "everyone", home);
  expect(timeline?.bars.some((bar) => bar.years.length > 0)).toBe(true);
  // Both parents' lines end where the child's bar begins: one line to look at.
  const starts = new Set(timeline?.bars.map((bar) => `${bar.row}:${bar.x0}`));
  for (const link of timeline?.links ?? []) {
    expect(link.x).toBeLessThan(link.born);
    for (const row of link.children) {
      expect(starts.has(`${row}:${link.born}`)).toBe(true);
    }
  }
  const hidden = poster("timeline", "everyone", home, 4, {
    livingYears: false,
  });
  const living = hidden.timeline?.bars.filter((bar) => bar.years === "") ?? [];
  expect(living.length).toBeGreaterThan(0);
});

const everyoneWithin = (reach: number | null) =>
  poster("tree", "everyone", home, 4, {
    reach,
    words: { ...WORDS, name: (personId) => displayName(snapshot, personId) },
  }).boxes;

test("where even A0 would print small names, the boxes of everyone are narrower", () => {
  const few = everyoneWithin(4);
  const many = everyoneWithin(8);
  const all = everyoneWithin(null);
  expect(new Set(few.map(({ width }) => width))).toEqual(new Set([BOX_WIDTH]));
  for (const boxes of [many, all]) {
    const [first] = boxes;
    expect(first?.width).toBeLessThan(BOX_WIDTH);
    expect(boxes.every(({ width }) => width === first?.width)).toBe(true);
    expect(overlapping(boxes)).toHaveLength(0);
  }
});

test("a name too long for two lines of a narrow box takes a third, not smaller letters", () => {
  const name = "Johann Gottlieb Lindner";
  const wide = boxName(name, WORDS.width, BOX_WIDTH);
  const narrow = boxName(name, WORDS.width, 34);
  expect(wide.lines).toEqual(["Johann Gottlieb", "Lindner"]);
  expect(narrow.lines).toEqual(["Johann", "Gottlieb", "Lindner"]);
  expect(narrow.fontSize).toBe(wide.fontSize);
});

const linesOf = (box: PosterBox) => nameIn(box, WORDS.width).lines.length;

test("a long name of a brother or sister stays in the room of their box", () => {
  const { boxes } = poster("tree", "both", home, 2, {
    siblings: "all",
    words: {
      ...WORDS,
      name: () => "Friedrich Wilhelm Christian von Hohenstein-Waldeck",
    },
  });
  const beside = boxes.filter(({ role }) => role === "sibling");
  const others = boxes.filter(({ role }) => role !== "sibling");
  expect(beside.length).toBeGreaterThan(0);
  expect(Math.max(...beside.map(linesOf))).toBe(2);
  expect(Math.max(...others.map(linesOf))).toBe(3);
});

test("one long name keeps a very large tree from being printed smaller", async () => {
  const large = await treeOf(
    Array.from({ length: 220 }, (_, index) => [
      [`Vater${index}`, `Mutter${index}`],
      [1, 2, 3].map((child) => `Kind${index}-${child}`),
    ])
  );
  const [longest] = large.persons.keys();
  const widthWith = (name: string) =>
    posterOf(large, "tree", "everyone", "", 4, {
      words: {
        ...WORDS,
        name: (id) => (id === longest ? name : "Anna Wolf"),
      },
    }).boxes[0]?.width;
  expect(widthWith("Anna Wolf")).toBeLessThan(BOX_WIDTH);
  expect(widthWith("Hohenstein-Waldeck-Pyrmonter")).toBe(BOX_WIDTH);
});

test("a tree on a card keeps its generations close", () => {
  const onSheet = poster("tree", "ancestors", home, 4);
  const onCard = poster("tree", "ancestors", home, 4, { card: true });
  expect(onCard.width).toBe(onSheet.width);
  expect(onCard.height).toBeLessThan(onSheet.height);
});

/** What a person of `treeOf` is called. */
const givenOf = (of: TreeSnapshot, id: string): string =>
  of.namesByPerson.get(id)?.[0]?.given ?? "";

/** Who is called `name` in a tree of `treeOf`. */
const called = (of: TreeSnapshot, name: string): string =>
  [...of.persons.keys()].find((id) => givenOf(of, id) === name) ?? "";

test("on arcs no box lies over another, brothers and sisters among them", () => {
  const ids = [...snapshot.persons.keys()];
  const over: string[] = [];
  for (let at = 0; at < ids.length; at += Math.ceil(ids.length / 60)) {
    const { boxes } = layoutPoster(snapshot, {
      ...reachOptions(null),
      generations: 5,
      rootId: ids[at] ?? "",
      siblings: "all",
      treeForm: "arc",
    });
    over.push(...overlapping(boxes).map((box) => box.key));
  }
  expect(over).toEqual([]);
});

const COUSINS: TestFamily[] = [
  [
    ["Ahn", "Ahnin"],
    ["Karl", "Lena"],
  ],
  [["Karl"], ["Vetter"]],
  [["Lena"], ["Base"]],
  [["Vetter", "Base"], ["Gemeinsam"]],
  [["Zweiter", "Base"], ["Halb"]],
];

test("who married a cousin keeps the children they have with someone else", async () => {
  const family = await treeOf(COUSINS);
  const root = called(family, "Ahn");
  const tree = posterOf(family, "tree", "descendants", root);
  expect(tree.shown).toBe(family.persons.size);
  const names = tree.boxes.map((box) => givenOf(family, box.personId));
  expect(names.filter((name) => name === "Halb")).toHaveLength(1);
  expect(names.filter((name) => name === "Gemeinsam")).toHaveLength(1);
  const { fan } = posterOf(family, "fan", "descendants", root);
  const fields = fan?.segments.map((each) => givenOf(family, each.personId));
  expect(fields?.filter((name) => name === "Halb")).toHaveLength(1);
  expect(fields?.filter((name) => name === "Gemeinsam")).toHaveLength(1);
});

test("cousins who married and have no other children are drawn once", async () => {
  const family = await treeOf(COUSINS.slice(0, 4));
  const root = called(family, "Ahn");
  const { boxes } = posterOf(family, "tree", "descendants", root);
  const drawn = boxes.flatMap((box) => [box.personId, ...box.partners]);
  expect(drawn).toHaveLength(new Set(drawn).size);
});

test("an ancestor met twice stands where they are nearest, with their parents above", async () => {
  // The father's mother and the mother are sisters.
  const family = await treeOf([
    [["Vater", "Mutter"], ["Ich"]],
    [["Tante"], ["Vater"]],
    [["Ahn"], ["Tante", "Mutter"]],
    [["Urahn"], ["Ahn"]],
  ]);
  const { boxes } = posterOf(
    family,
    "tree",
    "ancestors",
    called(family, "Ich"),
    4
  );
  const names = boxes.map((box) => givenOf(family, box.personId));
  expect(names.toSorted()).toEqual([
    "Ahn",
    "Ich",
    "Mutter",
    "Tante",
    "Urahn",
    "Vater",
  ]);
});

test("a fan of families draws a child of the person and their own child once", async () => {
  const family = await treeOf([
    [["Alt", "Frau"], ["Tochter"]],
    [["Alt", "Tochter"], ["Kind"]],
  ]);
  const { fan } = posterOf(
    family,
    "fan",
    "descendants",
    called(family, "Alt"),
    4,
    { families: true }
  );
  const fields = fan?.segments.map((each) => givenOf(family, each.personId));
  expect(fields?.filter((name) => name === "Kind")).toHaveLength(1);
});

test("within a reach, a partner stands beside the relative and not alone for an earlier marriage", async () => {
  const family = await treeOf([
    [
      ["Opa", "Oma"],
      ["Vater", "Tante"],
    ],
    [["Vater", "Mutter"], ["Ich"]],
    [["Onkel", "Erste"], []],
    [["Onkel", "Tante"], []],
  ]);
  const { sun } = posterOf(
    family,
    "stems",
    "everyone",
    called(family, "Ich"),
    4,
    { reach: 3 }
  );
  expect(sun?.fans.map((fan) => givenOf(family, fan.founderId))).toEqual([
    "Opa",
  ]);
});

test("on a timeline of descendants a partner has the colour of the branch, also with parents in the tree", async () => {
  const family = await treeOf([
    [
      ["Opa", "Oma"],
      ["Sohn", "Tochter"],
    ],
    [["Fremder"], ["Frau"]],
    [["Sohn", "Frau"], ["Enkel"]],
  ]);
  const { timeline } = posterOf(
    family,
    "timeline",
    "descendants",
    called(family, "Opa")
  );
  const barOf = (name: string) =>
    timeline?.bars.find((bar) => givenOf(family, bar.personId) === name);
  expect(barOf("Frau")?.group).toBe(barOf("Sohn")?.group ?? Number.NaN);
  expect(barOf("Frau")?.married).toBe(true);
  expect(barOf("Sohn")?.married).toBe(false);
});

test("two parents of one sex, or of none entered, both have their line on every kind", async () => {
  // `treeOf` enters nobody's sex.
  const family = await treeOf([
    [["Eins", "Zwei"], ["Ich"]],
    [["Oma"], ["Zwei"]],
  ]);
  const root = called(family, "Ich");
  const forebears = ["Eins", "Oma", "Zwei"];
  const { fan } = posterOf(family, "fan", "ancestors", root);
  const { boxes } = posterOf(family, "tree", "ancestors", root);
  const { timeline } = posterOf(family, "timeline", "ancestors", root);
  const namesOf = (drawn: readonly { personId: string }[] = []) =>
    drawn.map(({ personId }) => givenOf(family, personId)).toSorted();
  expect(namesOf(fan?.segments)).toEqual(forebears);
  expect(namesOf(boxes)).toEqual(["Eins", "Ich", "Oma", "Zwei"]);
  expect(namesOf(timeline?.bars)).toEqual(["Eins", "Ich", "Oma", "Zwei"]);
});

test("a child linked to two families of one father keeps the mother", async () => {
  const family = await treeOf([
    [["Vater", "Mutter"], ["Ich"]],
    [["Vater", "Andere"], ["Ich"]],
  ]);
  const root = called(family, "Ich");
  const sexes: Record<string, "M" | "F"> = { Mutter: "F", Vater: "M" };
  const persons = new Map(
    [...family.persons].map(([id, person]) => [
      id,
      { ...person, sex: sexes[givenOf(family, id)] ?? person.sex },
    ])
  );
  const { boxes } = posterOf({ ...family, persons }, "tree", "ancestors", root);
  expect(
    boxes.map(({ personId }) => givenOf(family, personId)).toSorted()
  ).toEqual(["Ich", "Mutter", "Vater"]);
});
