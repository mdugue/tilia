import { DEMO_PERSONS } from "../demo-family";
import type { DemoKey, DemoPerson, YearQualifier } from "../demo-family";
import { html } from "../html";
import type { Markup } from "../html";
import { toKurrent } from "../kurrent";

/**
 * The parts the companions of the lexicon are built from: a figure with
 * its caption, small family drawings, switches that show one side of a
 * drawing at a time (CSS only, they work without the script), words of a
 * source that explain themselves, and an old text in Kurrent beside its
 * transcription.
 */

/** A drawing or a piece of markup with its caption, like the lexicon's drawings. */
export const companionFigure = (
  content: Markup,
  caption: string,
  options: {
    alt?: string;
    title?: string;
    wide?: boolean;
    plain?: boolean;
  } = {}
): Markup =>
  html`<figure
    class="term-figure companion${options.wide ? " companion-wide" : ""}"
  >
    ${options.title ? html`<p class="companion-title">${options.title}</p>` : null}
    ${
      options.alt
        ? html`<div class="term-drawing" role="img" aria-label="${options.alt}">
            ${content}
          </div>`
        : html`<div
            class="${options.plain ? "companion-plain" : "term-drawing"}"
          >
            ${content}
          </div>`
    }
    ${caption ? html`<figcaption>${caption}</figcaption>` : null}
  </figure>`;

/* ------------------------------------------------------- Family drawings */

export interface KinNode {
  id: string;
  /** Left edge and top. */
  x: number;
  y: number;
  name: string;
  sub?: string;
  /** mark: the person the drawing is about; ghost: not related by blood. */
  tone?: "mark" | "plain" | "ghost";
  width?: number;
  /** For a switch: the choices it stands out in, "1 2". */
  in?: string;
}

export interface KinEdge {
  /** One parent, two parents (from their couple line) or the person a tie starts at. */
  from: string | readonly [string, string];
  to: string;
  kind?: "child" | "adopted" | "couple" | "tie";
  label?: string;
  in?: string;
}

const NODE_WIDTH = 112;
const NODE_HEIGHT = 36;
/** How far a tie between two boxes of one row hangs below them. */
const TIE_DROP = 14;

const nodeWidth = (node: KinNode): number => node.width ?? NODE_WIDTH;

const nodeBox = (node: KinNode): Markup => {
  const width = nodeWidth(node);
  const middle = node.x + width / 2;
  const mark = node.tone === "mark";
  const rectClass = {
    ghost: "fig-box fig-dashed",
    mark: "fig-mark",
    plain: "fig-box",
  }[node.tone ?? "plain"];
  const textClass = mark ? "fig-text fig-on-mark" : "fig-text";
  return html`<g ${node.in ? html`data-in="${node.in}"` : null}>
    <rect
      class="${rectClass}"
      x="${node.x}"
      y="${node.y}"
      width="${width}"
      height="${NODE_HEIGHT}"
      rx="6"
    />
    <text
      class="${textClass}"
      x="${middle}"
      y="${node.sub ? node.y + 13 : node.y + NODE_HEIGHT / 2}"
      text-anchor="middle"
      dominant-baseline="central"
      >${node.name}</text
    >
    ${
      node.sub
        ? html`<text
            class="${textClass} fig-small"
            x="${middle}"
            y="${node.y + 26}"
            text-anchor="middle"
            dominant-baseline="central"
            >${node.sub}</text
          >`
        : null
    }
  </g>`;
};

const edgePath = (
  edge: KinEdge,
  nodes: ReadonlyMap<string, KinNode>
): Markup | null => {
  const to = nodes.get(edge.to);
  if (!to) {
    return null;
  }
  const toMiddle = to.x + nodeWidth(to) / 2;
  const attrs = edge.in ? html`data-in="${edge.in}"` : null;
  if (typeof edge.from === "string" && edge.kind === "couple") {
    const from = nodes.get(edge.from);
    if (!from) {
      return null;
    }
    const y = from.y + NODE_HEIGHT / 2;
    const [left, right] = from.x < to.x ? [from, to] : [to, from];
    return html`<line
      class="fig-line fig-couple"
      ${attrs}
      x1="${left.x + nodeWidth(left)}"
      y1="${y}"
      x2="${right.x}"
      y2="${y}"
    />`;
  }
  if (typeof edge.from === "string" && edge.kind === "tie") {
    const from = nodes.get(edge.from);
    if (!from) {
      return null;
    }
    const x1 = from.x + nodeWidth(from) / 2;
    const y1 = from.y + NODE_HEIGHT / 2;
    const x2 = toMiddle;
    const y2 = to.y + NODE_HEIGHT / 2;
    if (from.y === to.y) {
      // Side by side: the tie hangs below the two boxes, its word under it.
      const bottom = from.y + NODE_HEIGHT;
      const middle = (x1 + x2) / 2;
      return html`<g ${attrs}>
        <path
          class="fig-line fig-tie"
          d="M${x1} ${bottom}Q${middle} ${bottom + TIE_DROP * 2} ${x2} ${bottom}"
        />
        ${edge.label ? html`<text class="fig-text fig-label fig-tie-label" x="${middle}" y="${bottom + TIE_DROP + 10}" text-anchor="middle" dominant-baseline="central">${edge.label}</text>` : null}
      </g>`;
    }
    const bend = (x1 + x2) / 2 + (y2 - y1) * 0.35;
    const labelY = (y1 + y2) / 2;
    return html`<g ${attrs}>
      <path
        class="fig-line fig-tie"
        d="M${x1} ${y1}Q${bend} ${labelY} ${x2} ${y2}"
      />
      ${edge.label ? html`<text class="fig-text fig-label fig-tie-label" x="${(x1 + x2) / 2 + (y2 - y1) * 0.2}" y="${labelY}" text-anchor="middle" dominant-baseline="central">${edge.label}</text>` : null}
    </g>`;
  }
  let startX: number;
  let startY: number;
  if (typeof edge.from === "string") {
    const from = nodes.get(edge.from);
    if (!from) {
      return null;
    }
    startX = from.x + nodeWidth(from) / 2;
    startY = from.y + NODE_HEIGHT;
  } else {
    const [a, b] = edge.from.map((id) => nodes.get(id));
    if (!(a && b)) {
      return null;
    }
    startX = (a.x + nodeWidth(a) / 2 + b.x + nodeWidth(b) / 2) / 2;
    startY = a.y + NODE_HEIGHT / 2;
  }
  const joint = (Math.max(startY, to.y - 24) + to.y) / 2;
  const cls = edge.kind === "adopted" ? "fig-line fig-dashed" : "fig-line";
  return html`<path
    class="${cls}"
    ${attrs}
    d="M${startX} ${startY}V${joint}H${toMiddle}V${to.y}"
  />`;
};

/** A small family drawing: boxes for persons, lines for couples and children. */
export const kinDrawing = (
  nodes: readonly KinNode[],
  edges: readonly KinEdge[],
  width = 400
): Markup => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const hanging = edges.some(
    (edge) =>
      edge.kind === "tie" &&
      typeof edge.from === "string" &&
      byId.get(edge.from)?.y === byId.get(edge.to)?.y
  );
  const height =
    Math.max(...nodes.map((node) => node.y + NODE_HEIGHT)) +
    (hanging ? TIE_DROP * 2 + 6 : 2);
  return html`<svg viewBox="0 0 ${width} ${height}">
    ${edges.map((edge) => edgePath(edge, byId))}
    ${nodes.map((node) => nodeBox(node))}
  </svg>`;
};

/* ---------------------------------------------------- Names and years */

/** The words for unsure years, as the lexicon carries them. */
export interface YearWords {
  about: string;
  after: string;
  before: string;
  calculated: string;
  estimated: string;
}

const qualified = (
  year: number | undefined,
  qualifier: YearQualifier | undefined,
  words: YearWords
): string => {
  if (year === undefined) {
    return "";
  }
  return qualifier ? `${words[qualifier]} ${year}` : String(year);
};

/** "1758–1825", "um 1702 – vor 1768", "* 1965". */
export const lifespan = (key: DemoKey, words: YearWords): string => {
  const person: DemoPerson = DEMO_PERSONS[key];
  const born = qualified(person.born, person.bornQ, words);
  let died = qualified(person.died, person.diedQ, words);
  if (person.diedFrom !== undefined && person.died !== undefined) {
    died = `${person.diedFrom}/${String(person.died).slice(2)}`;
  }
  if (!died) {
    return `* ${born}`;
  }
  const spaced = person.bornQ || person.diedQ ? " – " : "–";
  return `${born}${spaced}${died}`;
};

/** The name a person went by, else the first given name, with the surname. */
export const shortName = (key: DemoKey): string => {
  const person: DemoPerson = DEMO_PERSONS[key];
  return `${person.call ?? person.given.split(" ")[0] ?? ""} ${person.surname}`;
};

/* --------------------------------------------------------- Switches */

/**
 * Buttons above a drawing that show one side of it at a time. Parts with
 * `data-in="1 3"` stand out for the choices named; `data-for="2"` shows a
 * part for one choice only. Works without the script.
 */
export const toggleFigure = (
  id: string,
  choices: readonly string[],
  drawing: Markup,
  notes: readonly string[],
  options: {
    alt: string;
    legend: string;
    start?: number;
    title?: string;
    drawingClass?: string;
  }
): Markup => {
  const start = options.start ?? 1;
  return html`<figure class="term-figure companion toggle-fig">
    ${options.title ? html`<p class="companion-title">${options.title}</p>` : null}
    <fieldset class="toggle-choice">
      <legend class="visually-hidden">${options.legend}</legend>
      ${choices.map(
        (choice, index) =>
          html`<label>
            <input
              type="radio"
              name="toggle-${id}"
              value="${index + 1}"
              ${index + 1 === start ? html`checked` : null}
            />
            <span>${choice}</span>
          </label>`
      )}
    </fieldset>
    <div
      class="${options.drawingClass ?? "term-drawing"}"
      role="img"
      aria-label="${options.alt}"
    >
      ${drawing}
    </div>
    <figcaption>
      ${notes.map((note, index) => html`<span data-for="${index + 1}">${note}</span>`)}
    </figcaption>
  </figure>`;
};

/* ------------------------------------------------ Words that explain */

const TRAILING = /^[.,;:!?)]+/u;

const GLOSSED = /\[\[(?<word>[^|\]]+)\|(?<meaning>[^\]]+)\]\]/gu;

/** Splits "text [[word|meaning]] text" into plain parts and glossed words. */
export const glossParts = (
  text: string
): (string | { meaning: string; word: string })[] => {
  const parts: (string | { meaning: string; word: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(GLOSSED)) {
    const { meaning = "", word = "" } = match.groups ?? {};
    parts.push(text.slice(last, match.index), { meaning, word });
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return parts.filter((part) => part !== "");
};

/** The text a glossed source shows: every marked word without its meaning. */
export const glossPlain = (text: string): string =>
  text.replaceAll(GLOSSED, (_, word: string) => word);

/**
 * A line of a source whose marked words explain themselves below it when
 * tapped. Without the script every meaning stands in a list.
 */
export const glossFigure = (
  text: string,
  options: {
    caption: string;
    hint: string;
    title: string;
    code?: boolean;
    lang?: string;
  }
): Markup => {
  const parts = glossParts(text);
  const words = parts.filter((part) => typeof part !== "string");
  // A button never breaks like text, so punctuation right after it stays with it.
  const body = parts.map((part, index) => {
    if (typeof part === "string") {
      const before = parts[index - 1];
      return typeof before === "string" || before === undefined
        ? part
        : part.replace(TRAILING, "");
    }
    const next = parts[index + 1];
    const trailing =
      typeof next === "string" ? (TRAILING.exec(next)?.[0] ?? "") : "";
    const button = html`<button
      type="button"
      class="gloss-word"
      aria-pressed="false"
      data-gloss="${part.word.trim()}: ${part.meaning}"
    >
      ${part.word}
    </button>`;
    return trailing
      ? html`<span class="gloss-tie">${button}${trailing}</span>`
      : button;
  });
  return html`<figure class="term-figure companion gloss">
    <p class="companion-title">${options.title}</p>
    <div
      class="gloss-source${options.code ? " gloss-code" : ""}"
      ${options.lang ? html`lang="${options.lang}"` : null}
    >
      ${options.code ? html`<pre>${body}</pre>` : html`<p>${body}</p>`}
    </div>
    <p class="gloss-out" aria-live="polite">${options.hint}</p>
    <dl class="gloss-list">
      ${words.map(
        (word) =>
          html`<div>
            <dt>${word.word}</dt>
            <dd>${word.meaning}</dd>
          </div>`
      )}
    </dl>
    ${options.caption ? html`<figcaption>${options.caption}</figcaption>` : null}
  </figure>`;
};

/* ---------------------------------------------------- Kurrent and today */

export interface OldText {
  /** Where it stands: "Taufen, S. 112, Nr. 9". */
  heading: string;
  text: string;
}

/**
 * Old texts set in Kurrent, with a switch to their transcription. The
 * Kurrent is set in the typeface Wiegel Kurrent, not the writer's hand.
 */
export const kurrentTexts = (
  id: string,
  texts: readonly OldText[],
  options: {
    choices: readonly string[];
    caption: string;
    legend: string;
    title?: string;
  }
): Markup =>
  html`<figure class="term-figure companion toggle-fig old-texts">
    ${options.title ? html`<p class="companion-title">${options.title}</p>` : null}
    <fieldset class="toggle-choice">
      <legend class="visually-hidden">${options.legend}</legend>
      ${options.choices.map(
        (choice, index) =>
          html`<label>
            <input
              type="radio"
              name="toggle-${id}"
              value="${index + 1}"
              ${index === 0 ? html`checked` : null}
            />
            <span>${choice}</span>
          </label>`
      )}
    </fieldset>
    ${texts.map(
      (item) =>
        html`<div class="old-text">
          <p class="old-heading">${item.heading}</p>
          <p
            class="kurrent old-kurrent"
            data-for="1"
            lang="de"
            aria-hidden="true"
          >
            ${toKurrent(item.text)}
          </p>
          <p class="old-plain" data-for="2" lang="de">${item.text}</p>
          <p class="visually-hidden" data-for="1" lang="de">${item.text}</p>
        </div>`
    )}
    <figcaption>${options.caption}</figcaption>
  </figure>`;
