import { beforeAll, describe, expect, test } from "bun:test";

import {
  createDemoTree,
  isTreatedAsLiving,
  loadSnapshot,
  openTreeStore,
  parentsOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { gapsOf, livesOf, nearestFirst } from "../back-content";
import type { BackWords, OnFront, Told } from "../back-content";
import { countsOf, freePanels, placeBack, sharedOut } from "../back-parts";
import type { FoldBack, PersonEntry } from "../back-parts";
import { castOf } from "../cast";
import type { Casting } from "../cast";
import { INCLUDE_ALL } from "../include";
import { wrappedTo } from "../metrics";

const measure = (text: string): number => text.length * 0.5;
const A4 = { height: 297, width: 210 };
const PANELS = { columns: 3, rows: 3 };

const entries = (count: number): PersonEntry[] =>
  Array.from({ length: count }, (_, index) => ({
    lines: ["Vater", "Mutter"],
    name: `Person ${index}`,
    personId: `person-${index}`,
    squares: "A1",
    years: "",
  }));

const back = (names: number, more: Partial<FoldBack> = {}): FoldBack => ({
  cover: true,
  coverLook: {
    ground: "deep",
    kind: "Stammbaum",
    letter: "L",
    motif: "lines",
    picture: null,
    seed: "Lange",
  },
  dedication: "",
  gaps: null,
  lives: null,
  notes: null,
  register: {
    heading: "Register",
    howTo: "Buchstabe und Zahl nennen das Feld auf der Vorderseite.",
    lines: Array.from({ length: names }, () => ({
      letter: null,
      name: "Johann Lange",
      personId: "johann",
      squares: "A1",
      years: "",
    })),
  },
  ...more,
});

const part = (count: number, written = true) => ({
  entries: entries(count),
  heading: "Weiße Flecken",
  howTo: "Wer etwas weiß, trägt es hier ein.",
  written,
});

const counted = (content: FoldBack) =>
  countsOf(content, placeBack(content, PANELS, A4, measure));

/** The panel of an A4 sheet a place lies in. */
const panelOf = ({ x, y }: { x: number; y: number }): string =>
  `${Math.floor(x / 70)}:${Math.floor(y / 99)}`;

describe("the back's panels", () => {
  test("cover and, with an even number of columns, the other end stay free", () => {
    expect(freePanels({ columns: 4, rows: 3 }, true)).toHaveLength(10);
    expect(freePanels(PANELS, true)).toHaveLength(8);
    expect(freePanels(PANELS, false)).toHaveLength(9);
  });

  test("names the register has no room for are counted", () => {
    expect(counted(back(40)).leftOut).toBe(0);
    expect(counted(back(1000)).leftOut).toBeGreaterThan(0);
  });

  test("no name leaves the register for another part", () => {
    const full = counted(back(1000)).leftOut;
    const shared = counted(
      back(1000, {
        gaps: part(5),
        lives: part(5, false),
        notes: { heading: "" },
      })
    );
    expect(shared.leftOut).toBe(full);
    expect(shared).toMatchObject({ gaps: { held: 0, of: 5 }, notes: 0 });
  });

  test("a small family has room for every part", () => {
    expect(
      counted(
        back(20, {
          gaps: part(4),
          lives: part(4, false),
          notes: { heading: "" },
        })
      )
    ).toEqual({
      gaps: { held: 4, of: 4 },
      leftOut: 0,
      lives: { held: 4, of: 4 },
      notes: 3,
    });
  });

  test("no entry runs out of its panel or lies on another part's", () => {
    const placed = placeBack(
      back(60, {
        gaps: part(40),
        lives: part(40, false),
        notes: { heading: "" },
      }),
      PANELS,
      A4,
      measure
    );
    const used = [
      placed.register?.cells ?? [],
      placed.gaps?.entries ?? [],
      placed.lives?.entries ?? [],
      placed.notes,
    ].map((cells) => new Set(cells.map(panelOf)));
    const all = used.flatMap((panels) => [...panels]);
    expect(new Set(all).size).toBe(all.length);
    for (const { lines, y } of placed.gaps?.entries ?? []) {
      expect((y % 99) + 4.3 + lines.length * 7.5).toBeLessThanOrEqual(90.01);
    }
  });

  test("a life too long for its entry keeps its birth, children and death", () => {
    const lives = {
      ...part(1, false),
      entries: [
        {
          lines: [
            "* 1801",
            ...Array.from({ length: 12 }, (_, step) => `Schritt ${step}`),
            "3 Kinder",
            "† 1870",
          ],
          name: "Johann Lange",
          personId: "johann",
          squares: "A1",
          years: "",
        },
      ],
    };
    const [entry] =
      placeBack(back(5, { lives }), PANELS, A4, measure).lives?.entries ?? [];
    expect(entry?.lines).toHaveLength(9);
    expect(entry?.lines[0]).toBe("* 1801");
    expect(entry?.lines.slice(-3)).toEqual(["…", "3 Kinder", "† 1870"]);
  });

  test("one endless fact keeps no later life off the back", () => {
    const long = Array.from({ length: 200 }, (_, at) => `Beruf${at}`).join(" ");
    const [first, ...others] = entries(4);
    const lives = {
      ...part(4, false),
      entries: first
        ? [{ ...first, lines: ["* 1801", long, "† 1870"] }, ...others]
        : [],
    };
    const content = back(5, { lives });
    const placed = placeBack(content, PANELS, A4, measure);
    expect(countsOf(content, placed).lives).toEqual({ held: 4, of: 4 });
    const told = placed.lives?.entries[0]?.lines ?? [];
    expect(told).toHaveLength(9);
    expect(told[0]).toBe("* 1801");
    expect(told.at(-2)).toEndWith("…");
    expect(told.at(-1)).toBe("† 1870");
  });

  test("someone in many panels keeps a readable name, their squares below it", () => {
    const squares = "A1, B1, C1, D1, E1, F1, G1, H1, I1";
    const content = back(3);
    const [first] = content.register?.lines ?? [];
    if (!(content.register && first)) {
      throw new Error("No register");
    }
    content.register.lines[1] = { ...first, squares };
    const placed = placeBack(content, PANELS, A4, measure);
    const rows = placed.register?.rows ?? [];
    expect(rows[1]).toMatchObject({ name: "Johann Lange", squares: "" });
    const under = rows.slice(2).filter(({ name }) => !name);
    expect(under.map((row) => row.squares).join(" ")).toBe(squares);
    expect(countsOf(content, placed).leftOut).toBe(0);
  });

  test("panels are shared out in turn, each part no more than it fills", () => {
    expect(sharedOut(5, [9, 1, 4])).toEqual([2, 1, 2]);
    expect(sharedOut(9, [2, 0, 3])).toEqual([2, 0, 3]);
    expect(sharedOut(0, [2, 2])).toEqual([0, 0]);
  });

  test("a text is broken at its spaces", () => {
    expect(wrappedTo("aa bb cc", 5, (text) => text.length)).toEqual([
      "aa bb",
      "cc",
    ]);
  });
});

const WORDS: BackWords = {
  children: (count) => `${count} Kinder`,
  event: (event) => event.type,
  father: "Vater",
  mother: "Mutter",
  name: (personId) => personId,
  parent: "Elternteil",
  when: (event) => event.dateValue ?? "",
};
/** A poster of everyone, no one left out. */
const EVERYONE: Casting = {
  gone: new Set(),
  include: INCLUDE_ALL,
  part: "everyone",
  reach: null,
  rootId: "",
};

const linesOf = (
  snapshot: TreeSnapshot,
  front: readonly OnFront[],
  told: Partial<Told> = {}
): string[] =>
  livesOf(snapshot, front, WORDS, {
    livingYears: true,
    named: snapshot,
    ...told,
  }).flatMap(({ lines }) => [...lines]);

describe("what the back says", () => {
  let snapshot: TreeSnapshot;
  let home = "";
  let front: OnFront[] = [];

  beforeAll(async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const { homePersonId } = await createDemoTree(store, {});
    snapshot = await loadSnapshot(store.db);
    home = homePersonId;
    front = [...snapshot.persons.keys()].map((personId) => ({
      personId,
      squares: "A1",
      years: "",
    }));
  });

  test("the nearest ancestors come before everyone else", () => {
    const [first, second, third] = nearestFirst(snapshot, home, front);
    expect(first?.personId).toBe(home);
    const parents = parentsOf(snapshot, home).map(({ parentId }) => parentId);
    expect(parents).toContain(second?.personId ?? "");
    expect(parents).toContain(third?.personId ?? "");
  });

  test("a gap names exactly the parents who are missing", () => {
    const gaps = new Map(
      gapsOf(snapshot, front, WORDS).map(({ lines, name }) => [name, lines])
    );
    expect(gaps.size).toBeGreaterThan(0);
    for (const { personId } of front) {
      const known = new Set(
        parentsOf(snapshot, personId).map(({ parentId }) => parentId)
      ).size;
      expect(gaps.get(personId)?.length ?? 0).toBe(Math.max(0, 2 - known));
    }
  });

  test("a wedding with someone private has no date", () => {
    const [, partner = ""] =
      linesOf(snapshot, front)
        .map((line) => /^∞ (?<partner>[^,]+), /u.exec(line))
        .find(Boolean) ?? [];
    const person = snapshot.persons.get(partner);
    if (!person) {
      throw new Error("No dated wedding");
    }
    const persons = new Map([
      ...snapshot.persons,
      [partner, { ...person, isPrivate: true }],
    ]);
    const told = linesOf({ ...snapshot, persons }, front);
    expect(told).toContain(`∞ ${partner}`);
    expect(told.some((line) => line.startsWith(`∞ ${partner},`))).toBe(false);
  });

  test("a partner left off the front is not named on the back", () => {
    const wed = linesOf(snapshot, front).find((line) => line.startsWith("∞"));
    const [, partner = ""] = /^∞ (?<partner>[^,]+)/u.exec(wed ?? "") ?? [];
    expect(snapshot.persons.has(partner)).toBe(true);
    const told = linesOf(snapshot, front, {
      named: castOf(snapshot, { ...EVERYONE, gone: new Set([partner]) }).named,
    });
    expect(told.some((line) => line.startsWith(`∞ ${partner}`))).toBe(false);
  });

  test("lives are told of the dead alone", () => {
    const lives = livesOf(snapshot, front, WORDS, {
      livingYears: true,
      named: snapshot,
    });
    expect(lives.length).toBeGreaterThan(5);
    expect(lives.some(({ name }) => isTreatedAsLiving(snapshot, name))).toBe(
      false
    );
  });

  test("without the years of the living, no wedding with one of them is dated", () => {
    const dated = linesOf(snapshot, front, { livingYears: false }).filter(
      (line) => line.startsWith("∞ ") && line.includes(", ")
    );
    for (const line of dated) {
      const partner = line.slice(2, line.indexOf(","));
      expect(isTreatedAsLiving(snapshot, partner)).toBe(false);
    }
  });
});
