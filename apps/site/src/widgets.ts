import { dateLocale } from "./calendar";
import { SABINE_ANCESTORS, demoName, numbersOf } from "./demo-family";
import { gedcomDate, parseFuzzy, sortRange, yearPoint } from "./fuzzy-date";
import type { DayOf } from "./fuzzy-date";
import { html } from "./html";
import type { Markup } from "./html";
import { kekuleAnswer, kekuleNumber } from "./kekule";
import type { KekuleTexts } from "./kekule";
import { kekuleTree } from "./kekule-tree";
import type { KekuleTreeTexts } from "./kekule-tree";
import {
  isDirectLine,
  kinDegree,
  kinTermDe,
  kinTermEn,
  shortOrdinal,
} from "./kinship";
import type { KinSex } from "./kinship";
import { KINSHIP_TERMS } from "./kinship-terms";
import { soundCode, soundSteps } from "./phonetic";

/**
 * The companions of the lexicon that answer what a visitor types or picks:
 * each draws what its fields say, on the build for the first view and in
 * the visitor's browser after every change (`lexicon.ts`). Their words come
 * with the form as JSON; nothing leaves the page.
 */

/** The fields of a form, by name. */
export type Values = Readonly<Record<string, string>>;

export const fill = (
  template: string,
  values: Readonly<Record<string, string | number>>
): string =>
  template.replaceAll(/\{(?<key>\w+)\}/gu, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });

const numberIn = (
  value: string | undefined,
  min: number,
  max: number
): number | null => {
  const number = Number((value ?? "").trim());
  return Number.isInteger(number) && number >= min && number <= max
    ? number
    : null;
};

const isGerman = (locale: string): boolean => locale.startsWith("de");

/** The languages whose kinship terms come from the table of tree-utile. */
const tableOf = (locale: string) => {
  const language = locale.slice(0, 2);
  return language === "es" || language === "fr" || language === "pt"
    ? KINSHIP_TERMS[language]
    : undefined;
};

const formatNumber = (locale: string, number: number): string =>
  new Intl.NumberFormat(locale).format(number);

/* ---------------------------------------------------------------- Kekulé */

export interface KekuleWidgetTexts extends KekuleTexts {
  /** Under the answer when the demo family fills the place: `{name}`. */
  demo: string;
  /** When the field holds no number of 1 or more. */
  invalid: string;
  /** When the same person also has other numbers: `{numbers}`. */
  twice: string;
  tree: KekuleTreeTexts;
  /** What the tree shows, for people who cannot see it: `{n}`. */
  treeAlt: string;
}

const kekuleView = (
  values: Values,
  texts: KekuleWidgetTexts,
  locale: string
): Markup => {
  const number = kekuleNumber(values.number ?? "");
  if (number === null) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.invalid}</span></output
    >`;
  }
  const [result, facts] = kekuleAnswer(number, texts, locale);
  const key = SABINE_ANCESTORS[number];
  const others = key ? numbersOf(key).filter((other) => other !== number) : [];
  return html`<output aria-live="polite">
      <span class="calc-result">${result}</span>
      ${facts ? html`<span class="calc-facts">${facts}</span>` : null}
      ${
        key
          ? html`<span class="calc-facts"
              >${fill(texts.demo, { name: demoName(key) })}${
                others.length > 0
                  ? ` ${fill(texts.twice, { numbers: others.join(", ") })}`
                  : ""
              }</span
            >`
          : null
      }
    </output>
    <div
      class="widget-drawing kekule-drawing"
      role="img"
      aria-label="${fill(texts.treeAlt, { n: formatNumber(locale, number) })}"
    >
      ${kekuleTree(number, texts.tree)}
    </div>`;
};

/* ------------------------------------------------------------ Kinship */

export interface KinshipTexts {
  /** The common ancestors at the top of the drawing. */
  common: string;
  /** In direct line: `{degree}`. */
  direct: string;
  /** In the collateral line: `{degree}`. */
  collateral: string;
  /** Both counts at 0. */
  self: string;
  /** `{term}` */
  result: string;
  you: string;
  alt: string;
}

export const kinshipTerm = (
  up: number,
  down: number,
  sex: KinSex,
  locale: string
): string => {
  const table = tableOf(locale);
  if (table !== undefined) {
    return table.kin[`${up}.${down}.${sex}`] ?? "";
  }
  return isGerman(locale)
    ? kinTermDe({ down, up }, sex)
    : kinTermEn({ down, up }, sex);
};

const ROW = 30;

const kinDrawing = (
  up: number,
  down: number,
  term: string,
  texts: KinshipTexts
): Markup => {
  const rows = Math.max(up, down) + 1;
  const height = (rows - 1) * ROW + 52;
  const center = 160;
  const leftX = down === 0 ? center : 96;
  const rightX = up === 0 ? center : 224;
  const yOf = (row: number): number => 14 + row * ROW;
  const chain = (steps: number, x: number, label: string): Markup[] => {
    const parts: Markup[] = [];
    let fromX = center;
    for (let row = 1; row <= steps; row += 1) {
      const last = row === steps;
      parts.push(
        html`<line
          class="fig-line"
          x1="${fromX}"
          y1="${yOf(row - 1) + 6}"
          x2="${x}"
          y2="${yOf(row) - 6}"
        />`,
        html`<circle
          class="${last ? "fig-mark" : "fig-box"}"
          cx="${x}"
          cy="${yOf(row)}"
          r="${last ? 6 : 4.5}"
        />`
      );
      if (last) {
        parts.push(
          html`<text
            class="fig-text"
            x="${x}"
            y="${yOf(row) + 20}"
            text-anchor="middle"
            dominant-baseline="central"
            >${label}</text
          >`
        );
      }
      fromX = x;
    }
    return parts;
  };
  let topLabel = texts.common;
  if (up === 0) {
    topLabel = texts.you;
  } else if (down === 0) {
    topLabel = term;
  }
  return html`<svg viewBox="0 0 320 ${height}">
    <circle
      class="${up === 0 || down === 0 ? "fig-mark" : "fig-box"}"
      cx="${center}"
      cy="${yOf(0)}"
      r="6"
    />
    <text
      class="fig-text fig-label"
      x="${center + 12}"
      y="${yOf(0)}"
      dominant-baseline="central"
    >
      ${topLabel}
    </text>
    ${up > 0 ? chain(up, leftX, texts.you) : null}
    ${down > 0 ? chain(down, rightX, term) : null}
  </svg>`;
};

const kinshipView = (
  values: Values,
  texts: KinshipTexts,
  locale: string
): Markup => {
  const up = numberIn(values.up, 0, 8) ?? 0;
  const down = numberIn(values.down, 0, 8) ?? 0;
  const sex: KinSex = values.sex === "M" ? "M" : "F";
  if (up === 0 && down === 0) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.self}</span></output
    >`;
  }
  const term = kinshipTerm(up, down, sex, locale);
  const degree = kinDegree({ down, up });
  const line = isDirectLine({ down, up }) ? texts.direct : texts.collateral;
  return html`<output aria-live="polite">
      <span class="calc-result calc-big">${fill(texts.result, { term })}</span>
      <span class="calc-facts">${fill(line, { degree })}</span>
    </output>
    <div
      class="widget-drawing"
      role="img"
      aria-label="${fill(texts.alt, { down, term, up })}"
    >
      ${kinDrawing(up, down, term, texts)}
    </div>`;
};

/* ------------------------------------------------------- Name variants */

export interface NamesTexts {
  /** `{a}`, `{b}`, `{code}` */
  same: string;
  /** `{a}`, `{b}` */
  different: string;
  /** Under the letters: how the digits are merged. */
  how: string;
}

const letterRow = (name: string): Markup =>
  html`<ol class="sound-letters" aria-hidden="true">
    ${soundSteps(name).map(
      ([letter, code]) =>
        html`<li>
          <span>${letter}</span
          ><span class="${code ? "" : "sound-none"}">${code || "–"}</span>
        </li>`
    )}
    <li class="sound-code">
      <span>=</span><span>${soundCode(name) || "–"}</span>
    </li>
  </ol>`;

const namesView = (values: Values, texts: NamesTexts): Markup => {
  const a = (values.a ?? "").trim();
  const b = (values.b ?? "").trim();
  const codeA = soundCode(a);
  const codeB = soundCode(b);
  if (!(codeA && codeB)) {
    return html`<output aria-live="polite"></output>`;
  }
  const same = codeA === codeB;
  return html`<output aria-live="polite">
      <span class="calc-result"
        >${fill(same ? texts.same : texts.different, { a, b, code: codeA })}</span
      >
    </output>
    <div class="sound-rows">${letterRow(a)} ${letterRow(b)}</div>
    <p class="calc-note">${texts.how}</p>`;
};

/* ----------------------------------------------------- Uncertain dates */

export interface DatesTexts {
  alt: string;
  /** `{gedcom}` */
  gedcom: string;
  invalid: string;
  /** `{from}`, `{to}` */
  range: string;
  /** For one single day: `{from}`. */
  day: string;
  /** What each kind means. */
  kinds: Readonly<Record<string, string>>;
}

const dayText = (day: DayOf, locale: string): string =>
  new Intl.DateTimeFormat(dateLocale(locale), {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(Date.UTC(day.year, (day.month ?? 1) - 1, day.day ?? 1));

const TICKS = [1, 2, 5, 10, 20, 25, 50, 100] as const;

const timeline = (from: number, to: number, label: string): Markup => {
  const span = Math.max(to - from, 1);
  const pad = Math.max(span * 0.6, 6);
  const start = from - pad;
  const end = to + pad;
  const width = 300;
  const x = (year: number): number =>
    10 + ((year - start) / (end - start)) * width;
  const step =
    TICKS.find((tick) => (end - start) / tick <= 6) ?? TICKS.at(-1) ?? 100;
  const ticks: number[] = [];
  for (let year = Math.ceil(start / step) * step; year <= end; year += step) {
    ticks.push(year);
  }
  const left = x(from);
  const barWidth = Math.max(x(to) - left, 3);
  return html`<svg viewBox="0 0 320 64">
    <line class="fig-line" x1="10" y1="40" x2="310" y2="40" />
    ${ticks.map(
      (year) =>
        html`<line
            class="fig-line"
            x1="${x(year)}"
            y1="36"
            x2="${x(year)}"
            y2="44"
          />
          <text
            class="fig-text fig-label"
            x="${x(year)}"
            y="58"
            text-anchor="middle"
            >${year}</text
          >`
    )}
    <rect
      class="fig-mark"
      x="${left}"
      y="30"
      width="${barWidth}"
      height="20"
      rx="4"
      opacity="0.85"
    />
    <text
      class="fig-text"
      x="${Math.min(Math.max(left + barWidth / 2, 40), 280)}"
      y="16"
      text-anchor="middle"
    >
      ${label}
    </text>
  </svg>`;
};

const datesView = (
  values: Values,
  texts: DatesTexts,
  locale: string
): Markup => {
  const date = parseFuzzy(values.date ?? "");
  if (!date) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.invalid}</span></output
    >`;
  }
  const range = sortRange(date);
  const from = dayText(range.min, locale);
  const to = dayText(range.max, locale);
  const oneDay = from === to;
  return html`<output aria-live="polite">
      <span class="calc-result">${texts.kinds[date.kind] ?? ""}</span>
      <span class="calc-facts"
        >${fill(oneDay ? texts.day : texts.range, { from, to })}</span
      >
      <span class="calc-facts"
        >${fill(texts.gedcom, { gedcom: gedcomDate(date) })}</span
      >
    </output>
    <div
      class="widget-drawing"
      role="img"
      aria-label="${fill(texts.alt, { from, to })}"
    >
      ${timeline(yearPoint(range.min), yearPoint(range.max, true), values.date?.trim() ?? "")}
    </div>`;
};

/* --------------------------------------------- Civil registers in archives */

export interface RegisterTexts {
  /** The kinds, as the select names them, and their years of keeping. */
  kinds: Readonly<Record<"birth" | "marriage" | "death", string>>;
  /** Before 1874: no civil registers yet, except left of the Rhine. */
  early: string;
  /** 1874 and 1875: only in Prussia. */
  prussia: string;
  /** Still at the registry office: `{kind}`, `{year}`, `{until}`, `{years}`. */
  office: string;
  /** In an archive: `{kind}`, `{year}`, `{since}`, `{years}`. */
  archive: string;
  invalid: string;
  /** Who gets a certificate while it is at the office. */
  who: string;
  /** Where an archive is asked. */
  where: string;
}

export const REGISTER_YEARS = { birth: 110, death: 30, marriage: 80 } as const;
type RegisterKind = keyof typeof REGISTER_YEARS;

const registerView = (
  values: Values,
  texts: RegisterTexts,
  _locale: string,
  now: number
): Markup => {
  const year = numberIn(values.year, 1500, now);
  const kind: RegisterKind =
    values.kind === "marriage" || values.kind === "death"
      ? values.kind
      : "birth";
  if (year === null) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.invalid}</span></output
    >`;
  }
  const years = REGISTER_YEARS[kind];
  const ends = year + years;
  const parts: string[] = [];
  if (year < 1874) {
    parts.push(fill(texts.early, { year }));
  } else {
    if (year < 1876) {
      parts.push(texts.prussia);
    }
    const words = {
      kind: texts.kinds[kind],
      since: ends + 1,
      until: ends,
      year,
      years,
    };
    parts.push(
      ends < now
        ? `${fill(texts.archive, words)} ${texts.where}`
        : `${fill(texts.office, words)} ${texts.who}`
    );
  }
  const [first = "", ...rest] = parts;
  return html`<output aria-live="polite">
    <span class="calc-result">${first}</span>
    ${rest.map((line) => html`<span class="calc-facts">${line}</span>`)}
  </output>`;
};

/* ------------------------------------------------ The script at school */

export interface SchoolTexts {
  /** `{year}` of birth, `{start}` of school. */
  start: string;
  kurrent: string;
  suetterlinPrussia: string;
  suetterlin: string;
  latin: string;
  /** Started with Sütterlin and switched in 1941: `{grade}`. */
  switched: string;
  invalid: string;
  /** The bands of the drawing, in order. */
  bands: readonly string[];
  alt: string;
}

/** Children started school in the year they turned six. */
const SCHOOL_AGE = 6;
const BANDS = [
  { from: 1890, to: 1915 },
  { from: 1915, to: 1935 },
  { from: 1935, to: 1941 },
  { from: 1941, to: 1960 },
] as const;

/** Where a year stands on the school drawing. */
const schoolX = (year: number): number => 10 + ((year - 1890) / 70) * 460;

const schoolDrawing = (start: number, texts: SchoolTexts): Markup => {
  const marker = Math.min(Math.max(start, 1890), 1960);
  /** A band too narrow for its word gets it above the bar. */
  const narrow = (band: (typeof BANDS)[number]): boolean =>
    band.to - band.from < 10;
  return html`<svg viewBox="0 0 480 80">
    ${BANDS.map(
      (band, index) =>
        html`<rect
            class="${index % 2 === 0 ? "fig-box" : "fig-soft"}"
            x="${schoolX(band.from)}"
            y="28"
            width="${schoolX(band.to) - schoolX(band.from)}"
            height="22"
          />
          <text
            class="fig-text fig-label"
            x="${(schoolX(band.from) + schoolX(band.to)) / 2}"
            y="${narrow(band) ? 19 : 39}"
            text-anchor="middle"
            dominant-baseline="central"
            >${texts.bands[index] ?? ""}</text
          >`
    )}
    ${[1890, 1915, 1935, 1941, 1960].map(
      (year) =>
        html`<text
          class="fig-text fig-label fig-muted"
          x="${schoolX(year)}"
          y="68"
          text-anchor="middle"
          >${year}</text
        >`
    )}
    <path class="fig-mark" d="M${schoolX(marker)} 26l-5 -8h10z" />
    <line
      class="fig-pin"
      x1="${schoolX(marker)}"
      y1="26"
      x2="${schoolX(marker)}"
      y2="54"
    />
  </svg>`;
};

const schoolView = (values: Values, texts: SchoolTexts): Markup => {
  const year = numberIn(values.year, 1850, 2020);
  if (year === null) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.invalid}</span></output
    >`;
  }
  const start = year + SCHOOL_AGE;
  let script = texts.latin;
  if (start < 1915) {
    script = texts.kurrent;
  } else if (start < 1935) {
    script = texts.suetterlinPrussia;
  } else if (start < 1941) {
    script = `${texts.suetterlin} ${fill(texts.switched, { grade: 1941 - start + 1 })}`;
  }
  return html`<output aria-live="polite">
      <span class="calc-result">${fill(texts.start, { start, year })}</span>
      <span class="calc-facts">${script}</span>
    </output>
    <div
      class="widget-drawing"
      role="img"
      aria-label="${fill(texts.alt, { start })}"
    >
      ${schoolDrawing(start, texts)}
    </div>`;
};

/* ---------------------------------------------- Generations back: Ur-… */

export interface UrahnTexts {
  /** `{count}` persons in that generation. */
  count: string;
  /** Known in the demo family: `{names}`. */
  demo: string;
  /** None known in the demo family. */
  none: string;
  /** Before the counted form, `{short}`. */
  short: string;
  and: string;
}

/** "Urururgroßeltern" for 5 generations back, written out in full. */
export const urWordDe = (generations: number): string => {
  if (generations === 1) {
    return "Eltern";
  }
  const urs = Math.max(generations - 2, 0);
  if (urs === 0) {
    return "Großeltern";
  }
  return `Ur${"ur".repeat(urs - 1)}großeltern`;
};

/** "great-great-great-grandparents" for 5 generations back. */
export const urWordEn = (generations: number): string => {
  if (generations === 1) {
    return "parents";
  }
  return `${"great-".repeat(Math.max(generations - 2, 0))}grandparents`;
};

const shortWord = (generations: number, locale: string): string => {
  const greats = generations - 2;
  if (greats < 3 || tableOf(locale) !== undefined) {
    return "";
  }
  return isGerman(locale)
    ? `${greats}×-Urgroßeltern`
    : `${shortOrdinal(greats)} great-grandparents`;
};

const joinNames = (names: readonly string[], and: string): string =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1) ?? ""}`;

const urahnView = (
  values: Values,
  texts: UrahnTexts,
  locale: string
): Markup => {
  const generations = numberIn(values.generations, 1, 12) ?? 1;
  const word =
    tableOf(locale)?.back[generations - 1] ??
    (isGerman(locale) ? urWordDe(generations) : urWordEn(generations));
  const short = shortWord(generations, locale);
  const first = 2 ** generations;
  const names: string[] = [];
  for (let number = first; number < first * 2; number += 1) {
    const key = SABINE_ANCESTORS[number];
    if (key && !names.includes(demoName(key))) {
      names.push(demoName(key));
    }
  }
  return html`<output aria-live="polite">
    <span class="calc-result urahn-word" lang="${locale}">${word}</span>
    ${short ? html`<span class="calc-facts">${fill(texts.short, { short })}</span>` : null}
    <span class="calc-facts"
      >${fill(texts.count, { count: formatNumber(locale, first) })}
      ${names.length > 0 ? fill(texts.demo, { names: joinNames(names, texts.and) }) : texts.none}</span
    >
  </output>`;
};

/* --------------------------------------------- Ancestors double each time */

export interface DoublingTexts {
  /** `{generations}`, `{count}`, `{year}` */
  result: string;
  /** The same for one generation: `{count}`, `{year}`. */
  resultOne: string;
  /** All generations together: `{total}`. */
  total: string;
  /** From 33 generations on: more places than people alive today. */
  more: string;
  alt: string;
}

/** About 30 years from one generation to the next. */
const GENERATION_YEARS = 30;
/** Roughly the people alive today (United Nations, 8 billion in November 2022). */
const PEOPLE_TODAY = 8_000_000_000;
const DRAWN_GENERATIONS = 10;

const dots = (generations: number): Markup => {
  const shown = Math.min(generations, DRAWN_GENERATIONS);
  const count = 2 ** shown;
  // Wider than high, so that 1,024 dots still read as a crowd and not as a block.
  const columns = 2 ** Math.ceil(shown * 0.6);
  const rows = count / columns;
  const size = Math.min(300 / columns, 40);
  const radius = Math.max(size * 0.34, 1.2);
  const width = columns * size;
  const offset = (320 - width) / 2;
  const items: Markup[] = [];
  for (let index = 0; index < count; index += 1) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    items.push(
      html`<circle
        class="${count > 64 ? "fig-dot" : "fig-mark"}"
        cx="${offset + column * size + size / 2}"
        cy="${row * size + size / 2}"
        r="${radius}"
      />`
    );
  }
  return html`<svg viewBox="0 0 320 ${rows * size}">${items}</svg>`;
};

const doublingView = (
  values: Values,
  texts: DoublingTexts,
  locale: string,
  now: number
): Markup => {
  const generations = numberIn(values.generations, 1, 40) ?? 1;
  const count = 2 ** generations;
  const year = Math.round((now - generations * GENERATION_YEARS) / 10) * 10;
  return html`<output aria-live="polite">
      <span class="calc-result"
        >${fill(generations === 1 ? texts.resultOne : texts.result, { count: formatNumber(locale, count), generations, year })}</span
      >
      <span class="calc-facts"
        >${fill(texts.total, { total: formatNumber(locale, count * 2 - 2) })}${count > PEOPLE_TODAY ? ` ${texts.more}` : ""}</span
      >
    </output>
    ${
      generations <= DRAWN_GENERATIONS
        ? html`<div
            class="widget-drawing"
            role="img"
            aria-label="${fill(texts.alt, { count: formatNumber(locale, count) })}"
          >
            ${dots(generations)}
          </div>`
        : null
    }`;
};

/* ---------------------------------------- What there is for a given year */

export interface SourcesTexts {
  invalid: string;
  /** Each kind of source with its sentence for the year. */
  church: { before: string; some: string; most: string };
  civil: { none: string; rhine: string; prussia: string; all: string };
  calendar: { julian: string; mixed: string; gregorian: string };
  script: { kurrent: string; latin: string };
  ships: { before: string; hamburg: string };
  census: { heads: string; names: string; lost: string; closed: string };
  ahnenpass: string;
  /** The census of May 1939, with its cards on descent. */
  census1939: string;
  /**
   * Civil registration outside Germany: each country with the year its
   * registers began, and the sentences that list those begun by the year.
   */
  abroad: {
    countries: readonly { from: number; name: string }[];
    none: string;
    some: string;
  };
  /** Before each sentence: the name of the source. */
  names: Readonly<Record<string, string>>;
}

const censusLine = (
  year: number,
  texts: SourcesTexts["census"],
  now: number
): string | null => {
  if (year < 1790) {
    return null;
  }
  const census = Math.floor(year / 10) * 10;
  if (census === 1890) {
    return fill(texts.lost, { census });
  }
  if (census + 72 > now) {
    return fill(texts.closed, { census, open: census + 72 });
  }
  return fill(census < 1850 ? texts.heads : texts.names, { census });
};

const abroadLine = (
  year: number,
  texts: SourcesTexts["abroad"],
  locale: string
): string => {
  const begun = texts.countries
    .filter(({ from }) => from <= year)
    .map(({ from, name }) => `${name} (${from})`);
  if (begun.length === 0) {
    return texts.none;
  }
  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(
    begun
  );
  return fill(texts.some, { list });
};

const sourcesView = (
  values: Values,
  texts: SourcesTexts,
  locale: string,
  now: number
): Markup => {
  const year = numberIn(values.year, 1500, now);
  if (year === null) {
    return html`<output aria-live="polite"
      ><span class="calc-result">${texts.invalid}</span></output
    >`;
  }
  const rows: [string, string][] = [];
  const add = (name: string, line: string | null): void => {
    if (line) {
      rows.push([texts.names[name] ?? name, fill(line, { year })]);
    }
  };
  let church = texts.church.most;
  if (year < 1563) {
    church = texts.church.before;
  } else if (year < 1650) {
    church = texts.church.some;
  }
  add("church", church);
  let civil = texts.civil.all;
  if (year < 1798) {
    civil = texts.civil.none;
  } else if (year < 1874) {
    civil = texts.civil.rhine;
  } else if (year < 1876) {
    civil = texts.civil.prussia;
  }
  add("civil", civil);
  add("abroad", abroadLine(year, texts.abroad, locale));
  let calendar = texts.calendar.gregorian;
  if (year < 1582) {
    calendar = texts.calendar.julian;
  } else if (year < 1700) {
    calendar = texts.calendar.mixed;
  }
  add("calendar", calendar);
  add("script", year < 1941 ? texts.script.kurrent : texts.script.latin);
  if (year >= 1830 && year < 1850) {
    add("ships", texts.ships.before);
  } else if (year >= 1850 && year <= 1934) {
    add("ships", texts.ships.hamburg);
  }
  add("census", censusLine(year, texts.census, now));
  if (year === 1939) {
    add("census1939", texts.census1939);
  }
  if (year >= 1933 && year <= 1945) {
    add("ahnenpass", texts.ahnenpass);
  }
  return html`<output aria-live="polite">
    <dl class="sources-year">
      ${rows.map(
        ([name, line]) =>
          html`<div>
            <dt>${name}</dt>
            <dd>${line}</dd>
          </div>`
      )}
    </dl>
  </output>`;
};

/* ------------------------------------------------------------ All of them */

type View = (
  values: Values,
  texts: never,
  locale: string,
  now: number
) => Markup;

export const WIDGET_VIEWS = {
  dates: datesView,
  doubling: doublingView,
  kekule: kekuleView,
  kinship: kinshipView,
  names: namesView,
  register: registerView,
  school: schoolView,
  sources: sourcesView,
  urahn: urahnView,
} as const satisfies Readonly<Record<string, View>>;

export type WidgetName = keyof typeof WIDGET_VIEWS;

/** The view of a widget for the values and the texts of its form. */
export const widgetView = (
  name: WidgetName,
  values: Values,
  texts: unknown,
  locale: string,
  now: number
): Markup =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- each form carries the texts of its own view
  (WIDGET_VIEWS[name] as View)(values, texts as never, locale, now);
