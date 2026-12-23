import type { GlossaryFigure, GlossaryFigureId } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import type { SiteLocale } from "../site-locales";

/**
 * The drawings of the lexicon, drawn here as SVG so that they take the
 * colours of the page in light and dark and carry no picture files. Words in
 * a drawing come from the text of the language; everything else is shape.
 */

interface Box {
  height: number;
  /** Filled: the place the drawing is about. */
  mark?: boolean;
  text: string;
  width: number;
  x: number;
  y: number;
}

const box = ({ height, mark, text, width, x, y }: Box): Markup => html`
  <rect
    class="${mark ? "fig-mark" : "fig-box"}"
    x="${x}"
    y="${y}"
    width="${width}"
    height="${height}"
    rx="5"
  />
  <text
    class="${mark ? "fig-text fig-on-mark" : "fig-text"}"
    x="${x + width / 2}"
    y="${y + height / 2}"
    text-anchor="middle"
    dominant-baseline="central"
  >
    ${text}
  </text>
`;

const line = (x1: number, y1: number, x2: number, y2: number): Markup =>
  html`<line class="fig-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;

/** Rows of an ahnentafel, the person at the bottom, numbered after Kekulé. */
const ahnentafel = (rows: number, marked: ReadonlySet<number>): Markup[] => {
  const width = 320;
  const rowHeight = 34;
  const boxHeight = 22;
  const parts: Markup[] = [];
  for (let row = 0; row < rows; row += 1) {
    const count = 2 ** row;
    const slot = width / count;
    const y = (rows - 1 - row) * rowHeight + 4;
    for (let index = 0; index < count; index += 1) {
      const number = count + index;
      const boxWidth = Math.min(34, slot - 6);
      const x = slot * index + (slot - boxWidth) / 2;
      if (row > 0) {
        const childSlot = width / (count / 2);
        const childX = childSlot * Math.floor(index / 2) + childSlot / 2;
        parts.push(
          line(x + boxWidth / 2, y + boxHeight, childX, y + rowHeight)
        );
      }
      parts.push(
        box({
          height: boxHeight,
          mark: marked.has(number),
          text: String(number),
          width: boxWidth,
          x,
          y,
        })
      );
    }
  }
  return parts;
};

const kekule = (): Markup => html`
  <svg viewBox="0 0 320 106">${ahnentafel(3, new Set([1]))}</svg>
`;

/** The parents are first cousins: 8 and 12, 9 and 13 are the same people. */
const ahnenschwund = (): Markup => html`
  <svg viewBox="0 0 320 140">${ahnentafel(4, new Set([8, 9, 12, 13]))}</svg>
`;

/** Two lines down from the great-grandparents, three generations each. */
const cousin2 = ([top, ...rest]: readonly string[]): Markup => {
  const left = rest.slice(0, 3);
  const right = rest.slice(3, 6);
  const width = 146;
  const height = 26;
  const column = (labels: readonly string[], x: number): Markup[] =>
    labels.flatMap((label, index) => {
      const y = 48 + index * 42;
      const last = index === labels.length - 1;
      return [
        index > 0 ? line(x + width / 2, y - 16, x + width / 2, y) : html``,
        box({ height, mark: last, text: label, width, x, y }),
      ];
    });
  return html`
    <svg viewBox="0 0 320 162">
      ${line(160, 30, 81, 48)} ${line(160, 30, 239, 48)}
      ${box({ height, text: top ?? "", width: 170, x: 75, y: 4 })}
      ${column(left, 8)} ${column(right, 166)}
    </svg>
  `;
};

/** Average shared centimorgans (Shared cM Project, version 4). */
const SHARED_CM = [3485, 2613, 1754, 866, 229, 73] as const;
const MOST_CM = 3485;
const NUMBER_LOCALES: Readonly<Record<SiteLocale, string>> = {
  de: "de-DE",
  en: "en-GB",
  es: "es",
  fr: "fr-FR",
  pt: "pt-BR",
};

const centimorgan = (labels: readonly string[], locale: SiteLocale): Markup => {
  const format = new Intl.NumberFormat(NUMBER_LOCALES[locale]);
  const labelWidth = 128;
  const barWidth = 140;
  return html`
    <svg viewBox="0 0 320 ${SHARED_CM.length * 24 + 4}">
      ${SHARED_CM.map((cm, index) => {
        const y = index * 24 + 4;
        const length = Math.max(2, (cm / MOST_CM) * barWidth);
        return html`
          <text
            class="fig-text fig-label"
            x="${labelWidth - 8}"
            y="${y + 9}"
            text-anchor="end"
            dominant-baseline="central"
          >
            ${labels[index] ?? ""}
          </text>
          <rect
            class="fig-mark"
            x="${labelWidth}"
            y="${y + 2}"
            width="${length}"
            height="14"
            rx="3"
          />
          <text
            class="fig-text fig-label"
            x="${labelWidth + length + 6}"
            y="${y + 9}"
            dominant-baseline="central"
          >
            ${format.format(cm)} cM
          </text>
        `;
      })}
    </svg>
  `;
};

/** A point on a circle around the middle of the fan's base. */
const polar = (radius: number, angle: number): [number, number] => [
  160 + radius * Math.cos(angle),
  136 - radius * Math.sin(angle),
];

const sector = (
  inner: number,
  outer: number,
  from: number,
  to: number
): string => {
  const [ax, ay] = polar(outer, from);
  const [bx, by] = polar(outer, to);
  const [cx, cy] = polar(inner, to);
  const [dx, dy] = polar(inner, from);
  return `M${ax} ${ay}A${outer} ${outer} 0 0 1 ${bx} ${by}L${cx} ${cy}A${inner} ${inner} 0 0 0 ${dx} ${dy}Z`;
};

/** The person in the middle, then parents, grandparents, great-grandparents. */
const RINGS = [
  { inner: 0, outer: 34 },
  { inner: 36, outer: 66 },
  { inner: 68, outer: 98 },
  { inner: 100, outer: 128 },
] as const;
/** Places in the outer rings that are still empty, as research goes. */
const EMPTY = new Set(["3-2", "3-3", "3-6"]);

const sectorClass = (ring: number, index: number): string => {
  if (ring === 0) {
    return "fig-mark";
  }
  return EMPTY.has(`${ring}-${index}`) ? "fig-empty" : "fig-box";
};

const faecher = (): Markup => html`
  <svg viewBox="0 0 320 140">
    ${RINGS.map(({ inner, outer }, ring) => {
      const count = 2 ** ring;
      return Array.from({ length: count }, (_, index) => {
        const from = Math.PI - (Math.PI * index) / count;
        const to = Math.PI - (Math.PI * (index + 1)) / count;
        return html`<path
          class="${sectorClass(ring, index)}"
          d="${sector(inner, outer, from + 0.01, to - 0.01)}"
        />`;
      });
    })}
  </svg>
`;

const dot = (x: number, y: number, mark = false): Markup =>
  html`<circle
    class="${mark ? "fig-mark" : "fig-box"}"
    cx="${x}"
    cy="${y}"
    r="6"
  />`;

/** A person with parents and grandparents above. */
const up = (cx: number): Markup[] => [
  line(cx, 82, cx - 20, 52),
  line(cx, 82, cx + 20, 52),
  ...[-30, -10, 10, 30].map((dx) =>
    line(cx + (dx < 0 ? -20 : 20), 52, cx + dx, 22)
  ),
  dot(cx, 82, true),
  dot(cx - 20, 52),
  dot(cx + 20, 52),
  ...[-30, -10, 10, 30].map((dx) => dot(cx + dx, 22)),
];
/** A couple with children and grandchildren below; with `sonsOnly`, one son's line. */
const down = (cx: number, sonsOnly: boolean): Markup[] => {
  const children = [-24, 0, 24];
  const grandchildren = [-34, -14, 14, 34];
  return [
    ...children.map((dx) => line(cx, 22, cx + dx, 52)),
    ...grandchildren
      .filter((dx) => !sonsOnly || dx < 0)
      .map((dx) => line(cx + (dx < 0 ? -24 : 24), 52, cx + dx, 82)),
    dot(cx, 22, true),
    ...children.map((dx) => dot(cx + dx, 52)),
    ...grandchildren
      .filter((dx) => !sonsOnly || dx < 0)
      .map((dx) => dot(cx + dx, 82)),
  ];
};

/** Ahnentafel, Nachfahrentafel and Stammtafel side by side, as dots. */
const forms = (labels: readonly string[]): Markup => html`
  <svg viewBox="0 0 320 112">
    ${up(54)} ${down(160, false)} ${down(266, true)}
    ${labels.map(
      (label, index) =>
        html`<text
          class="fig-text fig-label"
          x="${54 + index * 106}"
          y="104"
          text-anchor="middle"
        >
          ${label}
        </text>`
    )}
  </svg>
`;

const drawing = (
  id: GlossaryFigureId,
  figure: GlossaryFigure,
  locale: SiteLocale
): Markup => {
  switch (id) {
    case "kekule": {
      return kekule();
    }
    case "ahnenschwund": {
      return ahnenschwund();
    }
    case "cousin2": {
      return cousin2(figure.labels);
    }
    case "centimorgan": {
      return centimorgan(figure.labels, locale);
    }
    case "faecher": {
      return faecher();
    }
    case "forms": {
      return forms(figure.labels);
    }
    default: {
      return html``;
    }
  }
};

/** A drawing with its caption; on a card the caption stands beside the name. */
export const glossaryFigure = (
  id: GlossaryFigureId,
  figure: GlossaryFigure,
  locale: SiteLocale,
  withCaption = true
): Markup => html`
  <figure class="term-figure">
    <div class="term-drawing" role="img" aria-label="${figure.alt}">
      ${drawing(id, figure, locale)}
    </div>
    ${withCaption ? html`<figcaption>${figure.caption}</figcaption>` : null}
  </figure>
`;
