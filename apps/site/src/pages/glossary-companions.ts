import type {
  CompanionId,
  CompanionText,
  GlossaryId,
  SiteText,
} from "../content/types";
import {
  DEMO_PERSONS,
  LINDNER_FAMILIES,
  SABINE_ANCESTORS,
  demoName,
  isDemoKey,
  numbersOf,
  sabineNumbers,
} from "../demo-family";
import type { DemoKey, DemoPerson } from "../demo-family";
import { isTermPage } from "../glossary";
import { html } from "../html";
import type { Markup } from "../html";
import { kekuleGeneration } from "../kekule";
import { toKurrent } from "../kurrent";
import type { SiteLocale } from "../site-locales";
import {
  companionFigure,
  glossFigure,
  kinDrawing,
  kurrentTexts,
  lifespan,
  shortName,
  toggleFigure,
} from "./companion-kit";
import type { KinEdge, KinNode } from "./companion-kit";
import { glossaryCalculator } from "./glossary-calculators";
import { kekuleWidget, widget } from "./glossary-widgets";

/**
 * The companions of the lexicon: for nearly every term something to look
 * at, try or read that shows what the term means, almost always with the
 * demo family Lindner. Each stands under its term on the lexicon, or on
 * the term's own page where it has one.
 */

interface Context {
  locale: SiteLocale;
  text: SiteText;
  /** The texts of this companion. */
  words: CompanionText;
}

const label = (words: CompanionText, key: string): string =>
  words.labels?.[key] ?? key;

const name = (key: DemoKey): string => demoName(key);

/* -------------------------------------------------- Family drawings */

const adoption = ({ text, words }: Context): Markup => {
  const { years } = text.glossary.kit;
  const nodes: KinNode[] = [
    {
      id: "wk",
      name: name("wk"),
      sub: label(words, "birth"),
      x: 0,
      y: 0,
      width: 128,
    },
    {
      id: "ca",
      name: name("ca"),
      sub: lifespan("ca", years),
      x: 148,
      y: 0,
      width: 128,
    },
    {
      id: "ct",
      name: name("ct"),
      sub: lifespan("ct", years),
      x: 288,
      y: 0,
      width: 140,
    },
    {
      id: "am",
      name: name("am"),
      sub: lifespan("am", years),
      tone: "mark",
      x: 152,
      y: 96,
      width: 128,
    },
  ];
  const edges: KinEdge[] = [
    { from: "ca", kind: "couple", to: "ct" },
    { from: "wk", to: "am" },
    { from: ["ca", "ct"], kind: "adopted", to: "am" },
  ];
  return companionFigure(kinDrawing(nodes, edges, 428), words.caption, {
    alt: words.alt,
  });
};

const grossonkel = ({ text, words }: Context): Markup => {
  const { years } = text.glossary.kit;
  const nodes: KinNode[] = [
    {
      id: "fb",
      name: name("fb"),
      sub: lifespan("fb", years),
      x: 30,
      y: 0,
      width: 136,
    },
    {
      id: "em",
      name: name("em"),
      sub: lifespan("em", years),
      x: 186,
      y: 0,
      width: 120,
    },
    {
      id: "hb",
      name: name("hb"),
      sub: lifespan("hb", years),
      x: 4,
      y: 70,
      width: 124,
    },
    {
      id: "ge",
      name: name("ge"),
      sub: label(words, "ge"),
      tone: "mark",
      x: 250,
      y: 70,
      width: 146,
    },
    {
      id: "rb",
      name: name("rb"),
      sub: lifespan("rb", years),
      x: 4,
      y: 140,
      width: 124,
    },
    {
      id: "sw",
      name: name("sw"),
      sub: lifespan("sw", years),
      tone: "mark",
      x: 4,
      y: 210,
      width: 124,
    },
  ];
  const edges: KinEdge[] = [
    { from: "fb", kind: "couple", to: "em" },
    { from: ["fb", "em"], to: "hb" },
    { from: ["fb", "em"], to: "ge" },
    { from: "hb", to: "rb" },
    { from: "rb", to: "sw" },
    { from: "ge", kind: "tie", label: label(words, "tie"), to: "sw" },
  ];
  return companionFigure(kinDrawing(nodes, edges), words.caption, {
    alt: words.alt,
  });
};

/**
 * One parent between two spouses, with a child from each marriage: the
 * drawing for half and step relations. Keys left to right: first spouse,
 * parent, second spouse, then the child of each marriage.
 */
interface TwoMarriages {
  first: DemoKey;
  parent: DemoKey;
  second: DemoKey;
  firstChild: DemoKey;
  secondChild: DemoKey;
}

const twoMarriages = (
  { text, words }: Context,
  family: TwoMarriages,
  mark: readonly string[],
  tie: KinEdge
): Markup => {
  const { years } = text.glossary.kit;
  const place = (key: DemoKey, x: number, y: number): KinNode => ({
    id: key,
    name: shortName(key),
    sub: lifespan(key, years),
    tone: mark.includes(key) ? "mark" : "plain",
    width: 112,
    x,
    y,
  });
  const nodes: KinNode[] = [
    place(family.first, 0, 0),
    place(family.parent, 144, 0),
    place(family.second, 288, 0),
    place(family.firstChild, 72, 96),
    place(family.secondChild, 216, 96),
  ];
  const edges: KinEdge[] = [
    { from: family.first, kind: "couple", to: family.parent },
    { from: family.parent, kind: "couple", to: family.second },
    { from: [family.first, family.parent], to: family.firstChild },
    { from: [family.parent, family.second], to: family.secondChild },
    tie,
  ];
  return companionFigure(kinDrawing(nodes, edges), words.caption, {
    alt: words.alt,
  });
};

/** Carl August Lindner's two marriages: his first wife died in childbed. */
const halbgeschwister = (context: Context): Markup =>
  twoMarriages(
    context,
    {
      first: "lb",
      firstChild: "ho",
      parent: "ca",
      second: "ct",
      secondChild: "pr",
    },
    ["ca"],
    { from: "ho", kind: "tie", label: label(context.words, "tie"), to: "pr" }
  );

/** Renate Brandt's two marriages. */
const stiefeltern = (context: Context): Markup =>
  twoMarriages(
    context,
    {
      first: "dw",
      firstChild: "sw",
      parent: "rb",
      second: "jp",
      secondChild: "sp",
    },
    ["jp", "sw"],
    { from: "jp", kind: "tie", label: label(context.words, "tie"), to: "sw" }
  );

const schwaegerschaft = ({ text, words }: Context): Markup => {
  const { years } = text.glossary.kit;
  const nodes: KinNode[] = [
    {
      id: "hb",
      name: name("hb"),
      sub: lifespan("hb", years),
      x: 60,
      y: 0,
      width: 124,
    },
    {
      id: "iw",
      name: name("iw"),
      sub: lifespan("iw", years),
      x: 216,
      y: 0,
      width: 124,
    },
    {
      id: "rb",
      name: name("rb"),
      sub: label(words, "related"),
      x: 4,
      y: 84,
      width: 124,
    },
    {
      id: "kb",
      name: name("kb"),
      sub: label(words, "related"),
      x: 148,
      y: 84,
      width: 112,
    },
    {
      id: "ms",
      name: name("ms"),
      sub: label(words, "inLaw"),
      tone: "ghost",
      x: 284,
      y: 84,
      width: 112,
    },
    {
      id: "sw",
      name: name("sw"),
      sub: lifespan("sw", years),
      tone: "mark",
      x: 4,
      y: 168,
      width: 124,
    },
  ];
  const edges: KinEdge[] = [
    { from: "hb", kind: "couple", to: "iw" },
    { from: ["hb", "iw"], to: "rb" },
    { from: ["hb", "iw"], to: "kb" },
    { from: "kb", kind: "couple", to: "ms" },
    { from: "rb", to: "sw" },
  ];
  return companionFigure(kinDrawing(nodes, edges), words.caption, {
    alt: words.alt,
  });
};

const seitenlinie = ({ words }: Context): Markup => {
  const nodes: KinNode[] = [
    { id: "fb", in: "1", name: shortName("fb"), x: 20, y: 0, width: 116 },
    { id: "em", in: "1", name: shortName("em"), x: 156, y: 0, width: 104 },
    { id: "hb", in: "1", name: shortName("hb"), x: 20, y: 70, width: 116 },
    { id: "iw", in: "1", name: shortName("iw"), x: 156, y: 70, width: 104 },
    { id: "ge", in: "2", name: shortName("ge"), x: 284, y: 70, width: 112 },
    { id: "rb", in: "1", name: shortName("rb"), x: 20, y: 140, width: 116 },
    { id: "kb", in: "2", name: shortName("kb"), x: 156, y: 140, width: 104 },
    {
      id: "sw",
      in: "1 2",
      name: shortName("sw"),
      tone: "mark",
      x: 20,
      y: 210,
      width: 116,
    },
    { id: "sp", in: "2", name: shortName("sp"), x: 156, y: 210, width: 104 },
  ];
  const edges: KinEdge[] = [
    { from: "fb", in: "1", kind: "couple", to: "em" },
    { from: ["fb", "em"], in: "1", to: "hb" },
    { from: ["fb", "em"], in: "2", to: "ge" },
    { from: "hb", in: "1", kind: "couple", to: "iw" },
    { from: ["hb", "iw"], in: "1", to: "rb" },
    { from: ["hb", "iw"], in: "2", to: "kb" },
    { from: "rb", in: "1", to: "sw" },
    { from: "rb", in: "2", to: "sp" },
  ];
  return toggleFigure(
    "seitenlinie",
    words.choices ?? [],
    kinDrawing(nodes, edges),
    words.notes ?? [],
    { alt: words.alt ?? "", legend: words.title ?? "" }
  );
};

const cousinOnceRemoved = ({ words }: Context): Markup => {
  const nodes: KinNode[] = [
    { id: "top", name: label(words, "grandparents"), x: 140, y: 0, width: 120 },
    { id: "parent", name: label(words, "parent"), x: 20, y: 66, width: 120 },
    { id: "uncle", name: label(words, "uncle"), x: 260, y: 66, width: 120 },
    {
      id: "you",
      name: label(words, "you"),
      tone: "mark",
      x: 20,
      y: 132,
      width: 120,
    },
    { id: "cousin", name: label(words, "cousin"), x: 260, y: 132, width: 120 },
    { id: "child", name: label(words, "child"), x: 20, y: 198, width: 120 },
    {
      id: "cousinChild",
      name: label(words, "cousinChild"),
      tone: "mark",
      x: 260,
      y: 198,
      width: 120,
    },
  ];
  const edges: KinEdge[] = [
    { from: "top", to: "parent" },
    { from: "top", to: "uncle" },
    { from: "parent", to: "you" },
    { from: "uncle", to: "cousin" },
    { from: "you", to: "child" },
    { from: "cousin", to: "cousinChild" },
    { from: "you", kind: "tie", label: label(words, "tie"), to: "cousinChild" },
  ];
  return companionFigure(kinDrawing(nodes, edges), words.caption, {
    alt: words.alt,
  });
};

const trauzeuge = ({ words }: Context): Markup => {
  const nodes: KinNode[] = [
    {
      id: "jgl",
      name: name("jgl"),
      sub: label(words, "groom"),
      tone: "mark",
      x: 64,
      y: 0,
      width: 146,
    },
    {
      id: "mr",
      name: name("mr"),
      sub: label(words, "bride"),
      tone: "mark",
      x: 230,
      y: 0,
      width: 146,
    },
    {
      id: "cf",
      name: name("cf"),
      sub: label(words, "cf"),
      x: 0,
      y: 96,
      width: 140,
    },
    {
      id: "gh",
      name: name("gh"),
      sub: label(words, "gh"),
      x: 150,
      y: 96,
      width: 140,
    },
    {
      id: "krause",
      name: "Johann Samuel Krause",
      sub: label(words, "krause"),
      tone: "ghost",
      x: 300,
      y: 96,
      width: 140,
    },
  ];
  const edges: KinEdge[] = [
    { from: "jgl", kind: "couple", to: "mr" },
    { from: ["jgl", "mr"], kind: "adopted", to: "cf" },
    { from: ["jgl", "mr"], kind: "adopted", to: "gh" },
    { from: ["jgl", "mr"], kind: "adopted", to: "krause" },
  ];
  return companionFigure(kinDrawing(nodes, edges, 440), words.caption, {
    alt: words.alt,
    title: words.title,
  });
};

/* ------------------------------------------------- Rings and fans */

/**
 * The people around Johann Gottlieb Lindner (born 1758) in three half
 * rings: family, godparents, neighbours. The neighbour Krause is known only
 * by name from the wedding of 1785, so he has no key and a hollow dot.
 */
const fanClub = ({ words }: Context): Markup => {
  const center = { x: 220, y: 206 };
  const rings = [60, 118, 176] as const;
  const point = (radius: number, degrees: number): [number, number] => [
    center.x + radius * Math.cos((degrees * Math.PI) / 180),
    center.y - radius * Math.sin((degrees * Math.PI) / 180),
  ];
  const half = (radius: number): string =>
    `M${center.x - radius} ${center.y}A${radius} ${radius} 0 0 1 ${center.x + radius} ${center.y}`;
  const people: {
    angle: number;
    name: string;
    nameOnly?: boolean;
    ring: number;
    role: string;
  }[] = [
    {
      angle: 150,
      name: shortName("jg"),
      ring: rings[0],
      role: label(words, "father"),
    },
    {
      angle: 30,
      name: shortName("cs"),
      ring: rings[0],
      role: label(words, "mother"),
    },
    {
      angle: 128,
      name: shortName("cf"),
      ring: rings[1],
      role: label(words, "godfather"),
    },
    {
      angle: 52,
      name: shortName("ad"),
      ring: rings[1],
      role: label(words, "godmother"),
    },
    {
      angle: 152,
      name: shortName("gh"),
      ring: rings[2],
      role: label(words, "miller"),
    },
    {
      angle: 28,
      name: label(words, "krause"),
      nameOnly: true,
      ring: rings[2],
      role: label(words, "neighbor"),
    },
  ];
  const ringNames = ["family", "godparents", "neighbors"] as const;
  return companionFigure(
    html`<svg viewBox="0 0 440 236">
      ${rings.map((radius) => html`<path class="fig-ring" d="${half(radius)}" />`)}
      <line
        class="fig-grid"
        x1="${center.x - rings[2] - 10}"
        y1="${center.y}"
        x2="${center.x + rings[2] + 10}"
        y2="${center.y}"
      />
      ${rings.map(
        (radius, index) =>
          html`<text
            class="fig-text fig-small fig-muted"
            x="${center.x}"
            y="${center.y - radius - 6}"
            text-anchor="middle"
            >${label(words, ringNames[index] ?? "")}</text
          >`
      )}
      ${people.map(({ angle, name: who, nameOnly, ring, role }) => {
        const [x, y] = point(ring, angle);
        return html`<circle
            class="${nameOnly ? "fig-box fig-dashed" : "fig-box"}"
            cx="${x}"
            cy="${y}"
            r="5.5"
          />
          <text class="fig-text" x="${x}" y="${y - 12}" text-anchor="middle"
            >${who}</text
          >
          <text
            class="fig-text fig-small fig-muted"
            x="${x}"
            y="${y + 16}"
            text-anchor="middle"
            >${role}</text
          >`;
      })}
      <circle class="fig-mark" cx="${center.x}" cy="${center.y}" r="8" />
      <text
        class="fig-text"
        x="${center.x}"
        y="${center.y + 24}"
        text-anchor="middle"
      >
        ${shortName("jgl")}, ${DEMO_PERSONS.jgl.born}
      </text>
    </svg>`,
    words.caption,
    { alt: words.alt }
  );
};

/* ----------------------------------------------- Sabine's ahnentafel */

const ahnentafel = ({ words }: Context): Markup => {
  const column = 150;
  const boxWidth = 142;
  const boxHeight = 26;
  const rowHeight = 30;
  const parts: Markup[] = [];
  for (let generation = 0; generation < 4; generation += 1) {
    const count = 2 ** generation;
    const slot = (8 / count) * rowHeight;
    for (let index = 0; index < count; index += 1) {
      const number = count + index;
      const key = SABINE_ANCESTORS[number];
      const x = generation * column + 2;
      const y = slot * index + slot / 2 - boxHeight / 2;
      if (generation > 0) {
        const childSlot = (8 / (count / 2)) * rowHeight;
        const childY = childSlot * Math.floor(index / 2) + childSlot / 2;
        parts.push(
          html`<path
            class="fig-line"
            d="M${x - column + boxWidth + 2} ${childY}H${x - 3}V${y + boxHeight / 2}H${x}"
          />`
        );
      }
      parts.push(
        html`<g>
          <rect
            class="${number === 1 ? "fig-mark" : "fig-box"}"
            x="${x}"
            y="${y}"
            width="${boxWidth}"
            height="${boxHeight}"
            rx="5"
          />
          <text
            class="fig-text ${number === 1 ? "fig-on-mark" : ""} fig-small fig-number"
            x="${x + 6}"
            y="${y + boxHeight / 2}"
            dominant-baseline="central"
            >${number}</text
          >
          <text
            class="fig-text ${number === 1 ? "fig-on-mark" : ""} fig-name"
            x="${x + 22}"
            y="${y + boxHeight / 2}"
            dominant-baseline="central"
            >${key ? shortName(key) : ""}</text
          >
        </g>`
      );
    }
  }
  return companionFigure(
    html`<svg viewBox="0 0 600 ${8 * rowHeight}">${parts}</svg>`,
    words.caption,
    { alt: words.alt, wide: true }
  );
};

/** Generations in an ancestor list are counted in Roman numerals. */
const roman = (number: number): string =>
  ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][
    number - 1
  ] ?? String(number);

const ahnenliste = ({ text, words }: Context): Markup => {
  const { years } = text.glossary.kit;
  const numbers = sabineNumbers();
  const byGeneration = new Map<number, number[]>();
  for (const number of numbers) {
    const generation = kekuleGeneration(number);
    byGeneration.set(generation, [
      ...(byGeneration.get(generation) ?? []),
      number,
    ]);
  }
  return companionFigure(
    html`<div class="ahnenliste">
      ${[...byGeneration.entries()].map(
        ([generation, list]) =>
          html`<section>
            <p class="ahnenliste-generation">
              ${roman(generation)}. ${label(words, "generation")}
            </p>
            <ol>
              ${list.map((number) => {
                const key = SABINE_ANCESTORS[number];
                if (!key) {
                  return null;
                }
                const [first] = numbersOf(key);
                return html`<li value="${number}">
                  <span class="ahnenliste-number">${number}</span> ${
                    first !== undefined && first !== number
                      ? html`<span class="ahnenliste-same"
                          >= ${first} ${name(key)}</span
                        >`
                      : html`<span>${name(key)}</span>
                          <span class="ahnenliste-years"
                            >${lifespan(key, years)}</span
                          >`
                  }
                </li>`;
              })}
            </ol>
          </section>`
      )}
    </div>`,
    words.caption,
    { title: words.title, wide: true }
  );
};

/* -------------------------------------------------- The descendants */

/** Where each descendant of Johann Christoph Lindner stands in the drawing. */
const DESCENDANT_PLACES: Readonly<
  Partial<Record<DemoKey, readonly [number, number]>>
> = {
  ad: [290, 1],
  am: [360, 5],
  aw: [230, 3],
  ca: [230, 4],
  cf: [56, 1],
  ea: [336, 4],
  em: [250, 6],
  fe: [290, 10],
  fw: [336, 3],
  ge: [350, 7],
  hb: [230, 7],
  ho: [160, 5],
  jc: [180, 0],
  je: [190, 10],
  jch: [70, 2],
  jg: [170, 1],
  jgl: [170, 2],
  kb: [340, 8],
  mr: [290, 2],
  pr: [270, 5],
  rb: [220, 8],
  sp: [330, 9],
  sw: [210, 9],
  wh: [110, 6],
};

const SHORT_LABELS: Readonly<Partial<Record<DemoKey, string>>> = {
  am: "Anna Martha",
  cf: "Carl Friedrich",
  ea: "Emilie",
  fw: "Friederike",
  ge: "Gertrud",
  jc: "Johann Christoph",
  jch: "Johanna",
  je: "Johanna",
  pr: "Paul Richard",
};

/** Walter Lindner back to Johann Christoph, father by father. */
const WALTER_LINE: readonly DemoKey[] = [
  "wh",
  "ho",
  "ca",
  "aw",
  "jgl",
  "jg",
  "jc",
];

const descendants = ({ words }: Context, id: string): Markup => {
  const rowHeight = 34;
  const parentsOf = new Map<DemoKey, { parent: DemoKey; adopted: boolean }[]>();
  for (const family of LINDNER_FAMILIES) {
    for (const child of family.children) {
      for (const partner of family.partners) {
        if (DESCENDANT_PLACES[partner]) {
          parentsOf.set(child.key, [
            ...(parentsOf.get(child.key) ?? []),
            { adopted: child.adopted ?? false, parent: partner },
          ]);
        }
      }
    }
  }
  /** On the Stammtafel: reached from Johann Christoph through sons only. */
  const inStem = (key: DemoKey): boolean => {
    if (key === "jc") {
      return true;
    }
    return (parentsOf.get(key) ?? []).some(
      ({ adopted, parent }) =>
        !adopted && DEMO_PERSONS[parent].sex === "M" && inStem(parent)
    );
  };
  const groups = (key: DemoKey): string => {
    const list = ["1"];
    if (inStem(key)) {
      list.push("2");
    }
    if (WALTER_LINE.includes(key)) {
      list.push("3");
    }
    return list.join(" ");
  };
  const place = (key: DemoKey): [number, number] => {
    const [x, row] = DESCENDANT_PLACES[key] ?? [0, 0];
    return [x, row * rowHeight + 10];
  };
  const keys = Object.keys(DESCENDANT_PLACES).filter(isDemoKey);
  const lines = keys.flatMap((key) =>
    (parentsOf.get(key) ?? []).map(({ adopted, parent }) => {
      const [x1, y1] = place(parent);
      const [x2, y2] = place(key);
      const shared = groups(key)
        .split(" ")
        .filter((group) => {
          if (group === "2") {
            return (
              !adopted &&
              DEMO_PERSONS[parent].sex === "M" &&
              groups(parent).includes("2")
            );
          }
          return groups(parent).split(" ").includes(group);
        })
        .join(" ");
      return html`<line
        class="fig-line${adopted ? " fig-dashed" : ""}"
        data-in="${shared}"
        x1="${x1}"
        y1="${y1}"
        x2="${x2}"
        y2="${y2}"
      />`;
    })
  );
  const dots = keys.map((key) => {
    const [x, y] = place(key);
    const person: DemoPerson = DEMO_PERSONS[key];
    const labelText = SHORT_LABELS[key] ?? person.call ?? person.given;
    return html`<g data-in="${groups(key)}">
      <circle
        class="${key === "jc" ? "fig-mark" : "fig-box"}"
        cx="${x}"
        cy="${y}"
        r="${key === "jc" ? 6 : 5}"
      />
      <text
        class="fig-text fig-small fig-halo"
        x="${x + 9}"
        y="${y}"
        dominant-baseline="central"
        >${labelText}</text
      >
    </g>`;
  });
  return toggleFigure(
    id,
    words.choices ?? [],
    html`<svg viewBox="0 0 420 ${10 * rowHeight + 22}">${lines}${dots}</svg>`,
    words.notes ?? [],
    { alt: words.alt ?? "", legend: words.title ?? "", title: words.title }
  );
};

/* --------------------------------------------- The men of the name */

/** The year a living person's bar runs to. */
const NOW = new Date().getFullYear();

/**
 * Life bars of one line of the family, oldest at the top, with each
 * person's word from the texts under the name. `open` draws a dashed lead
 * before the first bar: the line goes on, nobody knows to whom.
 */
const lifeLines = (
  keys: readonly DemoKey[],
  { text, words }: Context,
  options: {
    mark: DemoKey;
    range: readonly [number, number];
    ticks: readonly number[];
    open?: boolean;
  }
): Markup => {
  const { years } = text.glossary.kit;
  const [from, to] = options.range;
  const x = (year: number): number => 150 + ((year - from) / (to - from)) * 244;
  const rowHeight = 30;
  return companionFigure(
    html`<svg viewBox="0 0 400 ${keys.length * rowHeight + 20}">
      ${options.ticks.map(
        (year) =>
          html`<line
              class="fig-grid"
              x1="${x(year)}"
              y1="0"
              x2="${x(year)}"
              y2="${keys.length * rowHeight}"
            />
            <text
              class="fig-text fig-small"
              x="${x(year)}"
              y="${keys.length * rowHeight + 14}"
              text-anchor="middle"
              >${year}</text
            >`
      )}
      ${keys.map((key, index) => {
        const person: DemoPerson = DEMO_PERSONS[key];
        const y = index * rowHeight;
        const born = person.born ?? from;
        const died = person.died ?? NOW;
        return html`<g>
          <text
            class="fig-text fig-name"
            x="0"
            y="${y + 10}"
            dominant-baseline="central"
            >${shortName(key)}</text
          >
          <text
            class="fig-text fig-small fig-muted"
            x="0"
            y="${y + 23}"
            dominant-baseline="central"
            >${label(words, key)}</text
          >
          ${
            options.open && index === 0
              ? html`<line
                  class="fig-line fig-dashed"
                  x1="${x(from)}"
                  y1="${y + 12}"
                  x2="${x(born)}"
                  y2="${y + 12}"
                />`
              : null
          }
          <rect
            class="${key === options.mark ? "fig-mark" : "fig-bar"}"
            x="${x(born)}"
            y="${y + 6}"
            width="${x(died) - x(born)}"
            height="12"
            rx="3"
          />
        </g>`;
      })}
    </svg>`,
    words.caption,
    {
      alt: `${words.alt ?? ""} ${keys.map((key) => `${name(key)} (${lifespan(key, years)})`).join(", ")}`,
    }
  );
};

const mannesstamm = (context: Context): Markup =>
  lifeLines([...WALTER_LINE].toReversed(), context, {
    mark: "wh",
    range: [1690, 1930],
    ticks: [1700, 1750, 1800, 1850, 1900],
  });

/** Sabine Wolf's mothers, mother by mother: four women, then nobody knows. */
const mutterlinie = (context: Context): Markup =>
  lifeLines(["hl", "iw", "rb", "sw"], context, {
    mark: "sw",
    open: true,
    range: [1690, NOW],
    ticks: [1700, 1750, 1800, 1850, 1900, 1950, 2000],
  });

/* ----------------------------------------------- Dead ends of the tree */

const toterPunkt = ({ text, words }: Context): Markup => {
  const { years } = text.glossary.kit;
  const ends = [...new Set(Object.values(SABINE_ANCESTORS))].filter((key) => {
    const numbers = numbersOf(key);
    return numbers.every(
      (number) =>
        !(SABINE_ANCESTORS[number * 2] || SABINE_ANCESTORS[number * 2 + 1])
    );
  });
  const sorted = ends.toSorted(
    (a, b) => (DEMO_PERSONS[a].born ?? 0) - (DEMO_PERSONS[b].born ?? 0)
  );
  const from = 1690;
  const to = 1900;
  const x = (year: number): number => 10 + ((year - from) / (to - from)) * 190;
  const rowHeight = 21;
  const height = sorted.length * rowHeight + 24;
  return companionFigure(
    html`<svg viewBox="0 0 420 ${height}">
      ${[1700, 1750, 1800, 1850, 1900].map(
        (year) =>
          html`<line
              class="fig-grid"
              x1="${x(year)}"
              y1="0"
              x2="${x(year)}"
              y2="${sorted.length * rowHeight}"
            />
            <text
              class="fig-text fig-small"
              x="${x(year)}"
              y="${height - 6}"
              text-anchor="middle"
              >${year}</text
            >`
      )}
      ${sorted.map((key, index) => {
        const person: DemoPerson = DEMO_PERSONS[key];
        const y = index * rowHeight + 10;
        const open = key === "mse";
        return html`<g>
          <line
            class="fig-line fig-dashed"
            x1="${x(person.born ?? from)}"
            y1="${y}"
            x2="${x(from)}"
            y2="${y}"
          />
          <circle
            class="${open ? "fig-mark" : "fig-box"}"
            cx="${x(person.born ?? from)}"
            cy="${y}"
            r="${open ? 5.5 : 4.5}"
          />
          <text
            class="fig-text fig-small"
            x="${x(person.born ?? from) + 10}"
            y="${y}"
            dominant-baseline="central"
            >${name(key)},
            ${lifespan(key, years)}${open ? ` · ${label(words, "open")}` : ""}</text
          >
        </g>`;
      })}
    </svg>`,
    words.caption,
    { alt: words.alt, wide: true }
  );
};

/* ------------------------------------------------------- Time lines */

interface Span {
  from: number;
  to: number;
  label: string;
  tone?: "mark" | "soft" | "lost";
}

const spans = (
  rows: readonly Span[],
  range: readonly [number, number],
  ticks: readonly number[],
  markers: readonly { year: number; label: string }[] = []
): Markup => {
  const [from, to] = range;
  const left = 150;
  const x = (year: number): number =>
    left + ((year - from) / (to - from)) * (396 - left);
  const rowHeight = 24;
  const top = markers.length > 0 ? 22 : 0;
  const height = top + rows.length * rowHeight + 22;
  return html`<svg viewBox="0 0 400 ${height}">
    ${ticks.map(
      (year) =>
        html`<line
            class="fig-grid"
            x1="${x(year)}"
            y1="${top}"
            x2="${x(year)}"
            y2="${top + rows.length * rowHeight}"
          />
          <text
            class="fig-text fig-small"
            x="${x(year)}"
            y="${height - 6}"
            text-anchor="middle"
            >${year}</text
          >`
    )}
    ${rows.map((row, index) => {
      const y = top + index * rowHeight;
      const width = Math.max(x(row.to) - x(row.from), 4);
      const cls = { lost: "fig-empty", mark: "fig-mark", soft: "fig-bar" }[
        row.tone ?? "soft"
      ];
      return html`<text
          class="fig-text fig-small"
          x="0"
          y="${y + 11}"
          dominant-baseline="central"
          >${row.label}</text
        >
        <rect
          class="${cls}"
          x="${x(row.from)}"
          y="${y + 5}"
          width="${width}"
          height="13"
          rx="3"
        />`;
    })}
    ${markers.map(
      (marker) =>
        html`<line
            class="fig-pin"
            x1="${x(marker.year)}"
            y1="14"
            x2="${x(marker.year)}"
            y2="${top + rows.length * rowHeight}"
          />
          <text
            class="fig-text fig-small"
            x="${x(marker.year)}"
            y="10"
            text-anchor="middle"
            >${marker.label}</text
          >`
    )}
  </svg>`;
};

const quelle = ({ words }: Context): Markup =>
  companionFigure(
    spans(
      [
        { from: 1700, label: label(words, "marriages"), to: 1800 },
        { from: 1720, label: label(words, "baptisms"), to: 1790 },
        { from: 1740, label: label(words, "burials"), to: 1830 },
        { from: 1785, label: label(words, "bible"), to: 1920 },
        { from: 1848, label: label(words, "ship"), to: 1849 },
        { from: 1876, label: label(words, "dresden"), to: 1910 },
        { from: 1907, label: label(words, "breslau"), to: 1908 },
        { from: 1916, label: label(words, "letter"), to: 1917, tone: "mark" },
      ],
      [1700, 1930],
      [1700, 1750, 1800, 1850, 1900]
    ),
    words.caption,
    { alt: words.alt, title: words.title, wide: true }
  );

const passagierliste = ({ words }: Context): Markup =>
  companionFigure(
    spans(
      [
        { from: 1850, label: label(words, "hamburg"), to: 1934, tone: "mark" },
        { from: 1820, label: label(words, "newYork"), to: 1940 },
      ],
      [1820, 1940],
      [1820, 1850, 1880, 1910, 1940],
      [{ label: label(words, "emilie"), year: 1848 }]
    ),
    words.caption,
    { alt: words.alt }
  );

/** Where a census year stands on the census drawing. */
const censusX = (year: number): number => 12 + ((year - 1790) / 170) * 376;

const volkszaehlung = ({ words }: Context): Markup => {
  const censuses = Array.from({ length: 17 }, (_, index) => 1790 + index * 10);
  return companionFigure(
    html`<svg viewBox="0 0 400 82">
      <line
        class="fig-line"
        x1="${censusX(1790)}"
        y1="40"
        x2="${censusX(1960)}"
        y2="40"
      />
      ${censuses.map((year) => {
        let cls = "fig-mark";
        if (year === 1890 || year === 1960) {
          cls = "fig-empty";
        } else if (year < 1850) {
          cls = "fig-box";
        }
        return html`<circle
            class="${cls}"
            cx="${censusX(year)}"
            cy="40"
            r="6"
          />
          ${[1790, 1850, 1900, 1950].includes(year) ? html`<text class="fig-text fig-small" x="${censusX(year)}" y="64" text-anchor="middle">${year}</text>` : null}`;
      })}
      <text
        class="fig-text fig-small"
        x="${censusX(1890)}"
        y="22"
        text-anchor="middle"
      >
        ${label(words, "lost")}
      </text>
      <text
        class="fig-text fig-small"
        x="${censusX(1850)}"
        y="22"
        text-anchor="middle"
      >
        ${label(words, "emilie")}
      </text>
      <text
        class="fig-text fig-small"
        x="${censusX(1810)}"
        y="22"
        text-anchor="middle"
      >
        ${label(words, "heads")}
      </text>
      <text
        class="fig-text fig-small"
        x="${censusX(1960) - 4}"
        y="22"
        text-anchor="end"
      >
        ${label(words, "closed")}
      </text>
    </svg>`,
    words.caption,
    { alt: words.alt }
  );
};

const geburtsname = ({ words }: Context): Markup =>
  companionFigure(
    spans(
      [
        { from: 1938, label: "Renate Brandt", to: 1962, tone: "mark" },
        { from: 1962, label: "Renate Wolf", to: 1975 },
        { from: 1975, label: "Renate Peschel", to: 2026 },
      ],
      [1935, 2026],
      [1938, 1962, 1975, 2000]
    ),
    words.caption,
    { alt: words.alt }
  );

/* ------------------------------------------------------- Calendars */

const dayMs = 86_400_000;

const weekdayNames = (locale: SiteLocale): string[] => {
  const format = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "short",
  });
  // 6 January 2025 was a Monday.
  return Array.from({ length: 7 }, (_, index) =>
    format.format(Date.UTC(2025, 0, 6 + index)).replace(".", "")
  );
};

interface CalendarDay {
  number: number;
  /** Marked with a word below the number. */
  note?: string;
  tone?: "mark" | "gone" | "soft";
  /** Starts a new month: its short name. */
  month?: string;
}

/** Weeks from Monday to Sunday; `offset` empty days before the first one. */
const calendarGrid = (
  days: readonly CalendarDay[],
  offset: number,
  locale: SiteLocale
): Markup => {
  const cells: (CalendarDay | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...days,
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return html`<table class="mini-calendar">
    <thead>
      <tr>
        ${weekdayNames(locale).map((day) => html`<th scope="col">${day}</th>`)}
      </tr>
    </thead>
    <tbody>
      ${Array.from(
        { length: cells.length / 7 },
        (_, week) =>
          html`<tr>
            ${cells
              .slice(week * 7, week * 7 + 7)
              .map((cell) =>
                cell
                  ? html`<td class="${cell.tone ? `day-${cell.tone}` : ""}">
                      ${cell.month ? html`<span class="day-month">${cell.month}</span>` : null}<span
                        class="day-number"
                        >${cell.number}</span
                      >${cell.note ? html`<span class="day-note">${cell.note}</span>` : null}
                    </td>`
                  : html`<td></td>`
              )}
          </tr>`
      )}
    </tbody>
  </table>`;
};

const mondayOffset = (ms: number): number => (new Date(ms).getUTCDay() + 6) % 7;

const aufgebot = ({ locale, words }: Context): Markup => {
  const wedding = Date.UTC(1785, 4, 17);
  const banns = [3, 2, 1].map(
    (weeks) => wedding - (2 + 7 * (weeks - 1)) * dayMs
  );
  const first = banns[0] ?? wedding;
  const start = first - mondayOffset(first) * dayMs;
  const monthName = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const days: CalendarDay[] = [];
  for (let ms = start; ms <= wedding + 5 * dayMs; ms += dayMs) {
    const date = new Date(ms);
    const bann = banns.indexOf(ms);
    let day: CalendarDay = { number: date.getUTCDate() };
    if (ms === start || date.getUTCDate() === 1) {
      day = { ...day, month: monthName.format(ms) };
    }
    if (bann !== -1) {
      day = { ...day, note: `${bann + 1}.`, tone: "soft" };
    }
    if (ms === wedding) {
      day = { ...day, note: label(words, "wedding"), tone: "mark" };
    }
    days.push(day);
  }
  return companionFigure(calendarGrid(days, 0, locale), words.caption, {
    plain: true,
    title: words.title,
  });
};

const februar1700 = ({ locale, words }: Context): Markup => {
  // In the Julian calendar, 1 February 1700 fell on Gregorian 11 February.
  const firstJulian = Date.UTC(1700, 1, 11);
  const days: CalendarDay[] = [];
  for (let day = 1; day <= 29; day += 1) {
    days.push(day <= 18 ? { number: day } : { number: day, tone: "gone" });
  }
  const marchFirst: CalendarDay = {
    month: label(words, "march"),
    note: label(words, "next"),
    number: 1,
    tone: "mark",
  };
  const kept = days.slice(0, 18);
  const gone = days.slice(18);
  return companionFigure(
    html`${calendarGrid([...kept, marchFirst], mondayOffset(firstJulian), locale)}
      <p class="mini-calendar-gone">
        ${label(words, "gone")} ${gone.map((day) => day.number).join(", ")}
      </p>`,
    words.caption,
    { plain: true, title: words.title }
  );
};

/* ----------------------------------------------------- Lists of facts */

const pate = ({ words }: Context): Markup =>
  companionFigure(
    html`<table class="companion-table">
      <thead>
        <tr>
          <th scope="col">${label(words, "year")}</th>
          <th scope="col">${label(words, "child")}</th>
          <th scope="col">${label(words, "godparents")}</th>
        </tr>
      </thead>
      <tbody>
        ${(words.items ?? []).map((item) => {
          const [year = "", child = "", godparents = ""] = item.split(" | ");
          return html`<tr>
            <td>${year}</td>
            <td>${child}</td>
            <td>${godparents}</td>
          </tr>`;
        })}
      </tbody>
    </table>`,
    words.caption,
    { plain: true, title: words.title }
  );

const rufname = ({ words }: Context): Markup => {
  const keys: DemoKey[] = ["jgl", "ho", "wh", "em", "hb", "kw"];
  return companionFigure(
    html`<ul class="rufnamen">
      ${keys.map((key) => {
        const person = DEMO_PERSONS[key];
        const call = "call" in person ? person.call : undefined;
        const parts = person.given.split(" ");
        return html`<li>
          ${parts.map((part, index) => html`${index > 0 ? " " : ""}${part === call ? html`<u>${part}</u>` : part}`)}
          ${person.surname}
        </li>`;
      })}
    </ul>`,
    words.caption,
    { plain: true, title: words.title }
  );
};

const proofStandard = ({ words }: Context): Markup =>
  companionFigure(
    html`<ol class="proof-steps">
      ${(words.items ?? []).map((item) => {
        const [step = "", done = ""] = item.split(" | ");
        return html`<li><span class="proof-step">${step}</span> ${done}</li>`;
      })}
    </ol>`,
    words.caption,
    { plain: true, title: words.title }
  );

const LINK = /→ ?\[(?<number>\d+)\]/gu;

const ortsfamilienbuch = ({ words }: Context): Markup =>
  companionFigure(
    html`<div class="ofb">
      ${(words.items ?? []).map((item) => {
        const [number = "", ...rest] = item.split(" ");
        const body = rest.join(" ");
        const parts: (string | Markup)[] = [];
        let last = 0;
        for (const match of body.matchAll(LINK)) {
          parts.push(body.slice(last, match.index));
          const target = match.groups?.number ?? "";
          parts.push(html`<a href="#ofb-${target}">→ [${target}]</a>`);
          last = match.index + match[0].length;
        }
        parts.push(body.slice(last));
        const id = number.replaceAll(/\D/gu, "");
        return html`<p class="ofb-entry" id="ofb-${id}">
          <span class="ofb-number">${number}</span> ${parts}
        </p>`;
      })}
      <p class="ofb-legend">${label(words, "legend")}</p>
    </div>`,
    words.caption,
    { plain: true, title: words.title, wide: true }
  );

const beleg = ({ words }: Context): Markup =>
  companionFigure(
    html`<p class="citation-parts">
      ${(words.items ?? []).map((item) => {
        const [part = "", role = ""] = item.split(" | ");
        return html`<span class="citation-part"
          ><span class="citation-text">${part}</span
          ><span class="citation-role">${role}</span></span
        >`;
      })}
    </p>`,
    words.caption,
    { plain: true, title: words.title }
  );

const gedzip = ({ words }: Context): Markup =>
  companionFigure(
    html`<ul class="file-tree">
      ${(words.items ?? []).map((item) => {
        const depth = item.length - item.trimStart().length;
        const [file = "", note = ""] = item.trim().split(" | ");
        return html`<li style="--depth: ${depth / 2}">
          <code>${file}</code>${note ? html` <span>${note}</span>` : null}
        </li>`;
      })}
    </ul>`,
    words.caption,
    { plain: true, title: words.title }
  );

const patronym = ({ words }: Context): Markup =>
  companionFigure(
    html`<ol class="patronym-chain">
      ${(words.items ?? []).map((item) => {
        const [given = "", surname = "", note = ""] = item.split(" | ");
        return html`<li>
          <span class="patronym-name">${given} <strong>${surname}</strong></span
          >${note ? html`<span class="patronym-note">${note}</span>` : null}
        </li>`;
      })}
    </ol>`,
    words.caption,
    { plain: true, title: words.title }
  );

const lookalikes = ({ words }: Context): Markup =>
  companionFigure(
    html`<ul class="lookalikes">
      ${(words.items ?? []).map((group) => {
        const letters = group.split(" ");
        return html`<li>
          ${letters.map(
            (letter) =>
              html`<span class="lookalike"
                ><span class="kurrent" aria-hidden="true"
                  >${letter === "ſ" ? "s" : toKurrent(letter)}</span
                ><span class="kurrent-latin">${letter}</span></span
              >`
          )}
        </li>`;
      })}
    </ul>`,
    words.caption,
    { plain: true, title: words.title }
  );

/* -------------------------------------------------- Switches */

const dnaTest = ({ words }: Context): Markup => {
  const symbolOf = (number: number, female: boolean): string => {
    if (number === 1) {
      return label(words, "you");
    }
    return female ? "♀" : "♂";
  };
  const rows = 4;
  const width = 360;
  const parts: Markup[] = [];
  const yChain = new Set([1, 2, 4, 8]);
  const mtChain = new Set([1, 3, 7, 15]);
  const groupsOf = (number: number): string => {
    const list = ["3"];
    if (yChain.has(number)) {
      list.push("1");
    }
    if (mtChain.has(number)) {
      list.push("2");
    }
    return list.join(" ");
  };
  for (let row = 0; row < rows; row += 1) {
    const count = 2 ** row;
    const slot = width / count;
    const cy = (rows - 1 - row) * 44 + 14;
    for (let index = 0; index < count; index += 1) {
      const number = count + index;
      const cx = slot * index + slot / 2 + 20;
      if (row > 0) {
        const childSlot = width / (count / 2);
        const childX = childSlot * Math.floor(index / 2) + childSlot / 2 + 20;
        const childNumber = Math.floor(number / 2);
        const shared = groupsOf(number)
          .split(" ")
          .filter((group) => groupsOf(childNumber).split(" ").includes(group))
          .join(" ");
        parts.push(
          html`<line
            class="fig-line"
            data-in="${shared}"
            x1="${cx}"
            y1="${cy + 9}"
            x2="${childX}"
            y2="${cy + 35}"
          />`
        );
      }
      const female = number % 2 === 1 && number > 1;
      parts.push(
        html`<g data-in="${groupsOf(number)}">
          <circle
            class="${number === 1 ? "fig-mark" : "fig-box"} ${female ? "fig-female" : ""}"
            cx="${cx}"
            cy="${cy}"
            r="9"
          />
          <text
            class="fig-text fig-small ${number === 1 ? "fig-on-mark" : ""}"
            x="${cx}"
            y="${cy}"
            text-anchor="middle"
            dominant-baseline="central"
            >${symbolOf(number, female)}</text
          >
        </g>`
      );
    }
  }
  parts.push(
    html`<g data-in="3" data-only="3">
      ${[
        label(words, "half"),
        label(words, "quarter"),
        label(words, "eighth"),
      ].map(
        (share, index) =>
          html`<text
            class="fig-text fig-small"
            x="398"
            y="${(rows - 2 - index) * 44 + 14}"
            text-anchor="end"
            dominant-baseline="central"
            >${share}</text
          >`
      )}
    </g>`
  );
  return toggleFigure(
    "dna",
    words.choices ?? [],
    html`<svg viewBox="0 0 400 ${rows * 44}">${parts}</svg>`,
    words.notes ?? [],
    { alt: words.alt ?? "", legend: words.title ?? "", title: words.title }
  );
};

/** A box of the proband drawing: the 1 filled, a person without a number faint. */
const boxClass = (number: number | undefined): string => {
  if (number === 1) {
    return "fig-mark";
  }
  return number ? "fig-box" : "fig-box fig-faint";
};

/** The Kekulé numbers of the Brandt and Wolf ancestors, counted from `root`. */
const ahnentafelOf = (root: DemoKey): Map<DemoKey, number> => {
  const parents: Partial<Record<DemoKey, readonly [DemoKey, DemoKey]>> = {
    hb: ["fb", "em"],
    rb: ["hb", "iw"],
    sw: ["dw", "rb"],
  };
  const numbers = new Map<DemoKey, number>();
  const walk = (key: DemoKey, number: number): void => {
    numbers.set(key, number);
    const pair = parents[key];
    if (pair) {
      walk(pair[0], number * 2);
      walk(pair[1], number * 2 + 1);
    }
  };
  walk(root, 1);
  return numbers;
};

const proband = ({ words }: Context): Markup => {
  const choices: readonly DemoKey[] = ["sw", "rb", "hb"];
  const layout: { key: DemoKey; x: number; y: number }[] = [
    { key: "fb", x: 20, y: 0 },
    { key: "em", x: 210, y: 0 },
    { key: "hb", x: 20, y: 66 },
    { key: "iw", x: 210, y: 66 },
    { key: "rb", x: 20, y: 132 },
    { key: "dw", x: 210, y: 132 },
    { key: "sw", x: 115, y: 198 },
  ];
  const tables = choices.map((root) => ahnentafelOf(root));
  const width = 170;
  const height = 36;
  const box = (key: DemoKey, x: number, y: number): Markup =>
    html`<g>
      ${tables.map((numbers, index) => {
        const number = numbers.get(key);
        const root = number === 1;
        return html`<g data-only="${index + 1}">
          <rect
            class="${boxClass(number)}"
            x="${x}"
            y="${y}"
            width="${width}"
            height="${height}"
            rx="6"
          />
          <text
            class="fig-text ${root ? "fig-on-mark" : ""} fig-number-big"
            x="${x + 16}"
            y="${y + height / 2}"
            text-anchor="middle"
            dominant-baseline="central"
            >${number ?? ""}</text
          >
          <text
            class="fig-text ${root ? "fig-on-mark" : ""}"
            x="${x + 32}"
            y="${y + height / 2}"
            dominant-baseline="central"
            >${name(key)}</text
          >
        </g>`;
      })}
    </g>`;
  const at = (key: DemoKey): { x: number; y: number } =>
    layout.find((item) => item.key === key) ?? { x: 0, y: 0 };
  const child = (a: DemoKey, b: DemoKey, to: DemoKey): Markup => {
    const left = at(a);
    const right = at(b);
    const target = at(to);
    const startX = (left.x + right.x + width) / 2;
    const startY = left.y + height / 2;
    const joint = target.y - 12;
    return html`<path
      class="fig-line"
      d="M${startX} ${startY}V${joint}H${target.x + width / 2}V${target.y}"
    />`;
  };
  const couple = (a: DemoKey, b: DemoKey): Markup => {
    const left = at(a);
    const right = at(b);
    return html`<line
      class="fig-line"
      x1="${left.x + width}"
      y1="${left.y + height / 2}"
      x2="${right.x}"
      y2="${right.y + height / 2}"
    />`;
  };
  return toggleFigure(
    "proband",
    words.choices ?? [],
    html`<svg viewBox="0 0 400 236">
      ${couple("fb", "em")} ${couple("hb", "iw")} ${couple("rb", "dw")}
      ${child("fb", "em", "hb")} ${child("hb", "iw", "rb")}
      ${child("rb", "dw", "sw")}
      ${layout.map((item) => box(item.key, item.x, item.y))}
    </svg>`,
    words.notes ?? [],
    { alt: words.alt ?? "", legend: words.title ?? "", title: words.title }
  );
};

const primaerquelle = ({ words }: Context): Markup => {
  const items = [
    { at: [1, 1], choice: "1" },
    { at: [1, 2], choice: "2" },
    { at: [2, 1], choice: "3" },
  ] as const;
  const cell = 150;
  const left = 96;
  const top = 26;
  return toggleFigure(
    "primaer",
    words.choices ?? [],
    html`<svg viewBox="0 0 400 ${top + (cell * 2) / 1.5 + 30}">
      <text
        class="fig-text fig-small"
        x="${left + cell / 2}"
        y="12"
        text-anchor="middle"
      >
        ${label(words, "original")}
      </text>
      <text
        class="fig-text fig-small"
        x="${left + cell * 1.5}"
        y="12"
        text-anchor="middle"
      >
        ${label(words, "copy")}
      </text>
      <text
        class="fig-text fig-small"
        x="${left - 8}"
        y="${top + cell / 3}"
        text-anchor="end"
        dominant-baseline="central"
      >
        ${label(words, "firsthand")}
      </text>
      <text
        class="fig-text fig-small"
        x="${left - 8}"
        y="${top + cell}"
        text-anchor="end"
        dominant-baseline="central"
      >
        ${label(words, "heard")}
      </text>
      <rect
        class="fig-box"
        x="${left}"
        y="${top}"
        width="${cell * 2}"
        height="${(cell * 4) / 3}"
        rx="8"
      />
      <line
        class="fig-line"
        x1="${left + cell}"
        y1="${top}"
        x2="${left + cell}"
        y2="${top + (cell * 4) / 3}"
      />
      <line
        class="fig-line"
        x1="${left}"
        y1="${top + (cell * 2) / 3}"
        x2="${left + cell * 2}"
        y2="${top + (cell * 2) / 3}"
      />
      ${items.map(({ at, choice }) => {
        const cx = left + (at[0] - 0.5) * cell;
        const cy = top + (at[1] - 0.5) * ((cell * 2) / 3);
        return html`<g data-in="${choice}">
          <circle class="fig-mark" cx="${cx}" cy="${cy}" r="10" />
          <text
            class="fig-text fig-on-mark fig-small"
            x="${cx}"
            y="${cy}"
            text-anchor="middle"
            dominant-baseline="central"
            >${choice}</text
          >
        </g>`;
      })}
    </svg>`,
    words.notes ?? [],
    { alt: words.alt ?? "", legend: words.title ?? "", title: words.title }
  );
};

/* ------------------------------------------------------ Old texts */

const glossed = ({ text, words }: Context, code = false): Markup =>
  glossFigure(words.text ?? "", {
    caption: words.caption,
    code,
    hint: text.glossary.kit.hint,
    lang: "de",
    title: words.title ?? "",
  });

const oldTexts = (id: string, { text, words }: Context): Markup =>
  kurrentTexts(
    id,
    (words.items ?? []).map((item) => {
      const [heading = "", body = ""] = item.split(" | ");
      return { heading, text: body };
    }),
    {
      caption: words.caption,
      choices: text.glossary.kit.kurrent,
      legend: words.title ?? "",
      title: words.title,
    }
  );

/* ------------------------------------------------------ The registry */

type Build = (context: Context) => Markup;

/** The companion of each term, by the texts it takes. */
const STATIC: Readonly<Record<CompanionId, Build>> = {
  adoption,
  adressbuch: (context) => glossed(context),
  ahnenliste,
  ahnentafel,
  aufgebot,
  beleg,
  cousinOnceRemoved,
  descendants: (context) => descendants(context, "nachkommen"),
  dnaTest,
  fanClub,
  februar1700,
  gedcom: (context) => glossed(context, true),
  gedzip,
  geburtsname,
  grossonkel,
  halbgeschwister,
  kirchenbuch: (context) => oldTexts("kirchenbuch", context),
  latein: (context) => glossed(context),
  lookalikes,
  mannesstamm,
  mutterlinie,
  ortsfamilienbuch,
  passagierliste,
  pate,
  patronym,
  primaerquelle,
  proband,
  proofStandard,
  quelle,
  rufname,
  schwaegerschaft,
  seitenlinie,
  stiefeltern,
  taufe: (context) => glossed(context),
  toterPunkt,
  transkription: (context) => oldTexts("transkription", context),
  trauzeuge,
  volkszaehlung,
};

/** Which companion stands under which term, and where. */
interface Placement {
  companion?: CompanionId;
  /** A companion that answers in the browser. */
  widget?: (text: SiteText, locale: SiteLocale) => Markup;
  /** Where it stands: under the entry of the lexicon, on the term's page, or both. */
  on?: readonly ("lexicon" | "page")[];
}

const widgetOf =
  (
    key:
      | "kinship"
      | "names"
      | "dates"
      | "register"
      | "school"
      | "urahn"
      | "doubling"
      | "sources",
    first?: (text: SiteText) => Record<string, string>
  ) =>
  (text: SiteText, locale: SiteLocale): Markup => {
    const { form, ...texts } = text.glossary.widgets[key];
    return widget(key, texts, form, locale, first?.(text));
  };

const PLACEMENTS: Readonly<Partial<Record<GlossaryId, readonly Placement[]>>> =
  {
    adoption: [{ companion: "adoption" }],
    adressbuch: [{ companion: "adressbuch" }],
    ahnenforschung: [{ widget: widgetOf("sources") }],
    ahnenliste: [{ companion: "ahnenliste" }],
    ahnentafel: [{ companion: "ahnentafel" }],
    aufgebot: [{ companion: "aufgebot" }],
    beleg: [{ companion: "beleg" }],
    cousinOnceRemoved: [{ companion: "cousinOnceRemoved" }],
    dnaTest: [{ companion: "dnaTest", on: ["lexicon", "page"] }],
    fanClub: [{ companion: "fanClub" }],
    gedcom: [{ companion: "gedcom" }],
    gedzip: [{ companion: "gedzip" }],
    geburtsname: [{ companion: "geburtsname" }],
    grossonkel: [{ companion: "grossonkel" }],
    halbgeschwister: [{ companion: "halbgeschwister" }],
    kalender: [
      {
        widget: (text, locale) =>
          glossaryCalculator("kalender", text, locale) ?? html``,
      },
      { companion: "februar1700", on: ["lexicon", "page"] },
    ],
    kekule: [{ widget: kekuleWidget }],
    kirchenbuch: [{ companion: "kirchenbuch", on: ["lexicon", "page"] }],
    kurrent: [
      {
        widget: (text, locale) =>
          glossaryCalculator("kurrent", text, locale) ?? html``,
      },
      { companion: "lookalikes" },
    ],
    latein: [{ companion: "latein" }],
    mannesstamm: [{ companion: "mannesstamm" }],
    mutterlinie: [{ companion: "mutterlinie" }],
    nachfahrentafel: [{ companion: "descendants" }],
    namensvariante: [{ widget: widgetOf("names") }],
    ortsfamilienbuch: [{ companion: "ortsfamilienbuch" }],
    passagierliste: [{ companion: "passagierliste", on: ["lexicon", "page"] }],
    pate: [{ companion: "pate" }],
    patronym: [{ companion: "patronym" }],
    personenstandsregister: [{ widget: widgetOf("register") }],
    primaerquelle: [{ companion: "primaerquelle" }],
    proband: [{ companion: "proband" }],
    proofStandard: [{ companion: "proofStandard" }],
    quelle: [{ companion: "quelle" }],
    rufname: [{ companion: "rufname" }],
    schwaegerschaft: [{ companion: "schwaegerschaft" }],
    seitenlinie: [{ companion: "seitenlinie" }],
    stammbaum: [
      {
        widget: (text, locale) =>
          STATIC.descendants({
            locale,
            text,
            words: text.glossary.companions.descendants,
          }),
      },
    ],
    stiefeltern: [{ companion: "stiefeltern" }],
    suetterlin: [{ widget: widgetOf("school") }],
    taufe: [{ companion: "taufe" }],
    toterPunkt: [{ companion: "toterPunkt", on: ["lexicon", "page"] }],
    transkription: [{ companion: "transkription" }],
    trauzeuge: [{ companion: "trauzeuge" }],
    unsicheresDatum: [
      {
        widget: widgetOf(
          "dates",
          (text) => text.glossary.widgets.dates.form.chips?.[0]?.values ?? {}
        ),
      },
    ],
    urahn: [{ widget: widgetOf("urahn") }],
    verwandtschaftsgrad: [{ widget: widgetOf("kinship") }],
    volkszaehlung: [{ companion: "volkszaehlung", on: ["lexicon"] }],
    vorfahren: [{ widget: widgetOf("doubling") }],
  };

/** The terms that have a companion: the lexicon lists them and their pages load the script. */
export const hasCompanion = (id: GlossaryId): boolean =>
  PLACEMENTS[id] !== undefined;

/**
 * The companions of a term where it stands. On the lexicon a term with a
 * page of its own keeps only what is placed there too; the page has the rest.
 */
export const glossaryCompanions = (
  id: GlossaryId,
  text: SiteText,
  locale: SiteLocale,
  where: "lexicon" | "page"
): Markup | null => {
  const placements = PLACEMENTS[id] ?? [];
  const defaultPlace = isTermPage(id) ? "page" : "lexicon";
  const shown = placements.filter((placement) =>
    (placement.on ?? [defaultPlace]).includes(where)
  );
  if (shown.length === 0) {
    return null;
  }
  return html`${shown.map((placement) => {
    if (placement.widget) {
      return placement.widget(text, locale);
    }
    if (placement.companion) {
      return STATIC[placement.companion]({
        locale,
        text,
        words: text.glossary.companions[placement.companion],
      });
    }
    return null;
  })}`;
};
