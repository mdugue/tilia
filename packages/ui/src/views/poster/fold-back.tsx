import {
  CREDIT,
  paperColours,
  POSTER_FONTS,
  TITLE_LINE_HEIGHT,
  nameFontOf,
} from "./art";
import type { PosterStyle } from "./art";
import { hueOf, inkOn, mix } from "./colours";
import type { Measure } from "./metrics";
import type { Panels } from "./paper";

/*
 * The back of a folded plan. Folded as the steps say, the panel at the top
 * right lies outside and is the cover; with an even number of columns the
 * one at the top left is the outside of the other end. The panels between
 * and below carry the name register.
 */

export interface RegisterLine {
  name: string;
  years: string;
  squares: string;
  /** The letter the names from here on begin with, where a new one starts. */
  letter: string | null;
}

export interface FoldBack {
  cover: boolean;
  register: { heading: string; howTo: string; lines: RegisterLine[] } | null;
}

/** Room inside a panel, off its creases, in mm. */
const PAD = 9;
const LINE_TEXT = 2.9;
const LINE_STEP = 4.3;
/** A register with room to spare grows by this much at most. */
const MOST_GROWTH = 1.25;
/** A crowded register shrinks no further than this share of its size. */
const LEAST_SHRINK = 0.6;
const HEADING = 6;
const HOW_TO = 2.9;
const HEAD_ROOM = 21;
/** Names stand in from the letter they begin with. */
const LETTER_ROOM = 6;

interface Cell {
  x: number;
  y: number;
}

/** The panels free for the register, in reading order. */
export const freePanels = (
  { columns, rows }: Panels,
  cover: boolean
): { column: number; row: number }[] =>
  Array.from({ length: columns * rows }, (_, index) => ({
    column: index % columns,
    row: Math.floor(index / columns),
  })).filter(
    ({ column, row }) =>
      !cover ||
      row > 0 ||
      !(column === columns - 1 || (column === 0 && columns % 2 === 0))
  );

/** Text broken at its spaces into lines no wider than `room` font heights. */
export const wrappedTo = (
  text: string,
  room: number,
  measure: Measure
): string[] => {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= room) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
};

const MOST_TITLE_LINES = 4;
const TITLE_SHRINK = 0.92;
const TITLE_TRIES = 24;

/** The cover's title as large as it fits the panel in a few lines. */
const coverTitle = (
  title: string,
  width: number,
  high: number,
  measure: Measure
): { lines: string[]; size: number } => {
  let size = width * 0.15;
  let lines = wrappedTo(title, width / size, measure);
  for (
    let index = 0;
    index < TITLE_TRIES &&
    (lines.length > MOST_TITLE_LINES ||
      lines.length * size * TITLE_LINE_HEIGHT > high ||
      lines.some((line) => measure(line) * size > width));
    index += 1
  ) {
    size *= TITLE_SHRINK;
    lines = wrappedTo(title, width / size, measure);
  }
  return { lines, size };
};

/** Half rings in the colours of the family, one inside the other. */
const Rings = ({
  x,
  y,
  radius,
  hues,
  paper,
}: {
  x: number;
  y: number;
  radius: number;
  hues: readonly string[];
  paper: string;
}) => (
  <g>
    {hues.map((hue, index) => {
      const r = radius * (1 - index / (hues.length + 1));
      return (
        <path
          d={`M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r} ${y} Z`}
          fill={hue}
          key={r}
          stroke={paper}
          strokeWidth={radius * 0.025}
        />
      );
    })}
  </g>
);

const RINGS = 4;

/** How many lines of the register the back holds, one every `step` mm. */
const linesHeld = (
  { columns, rows }: Panels,
  height: number,
  cover: boolean,
  head: number,
  step: number
): number => {
  const high = height / rows - 2 * PAD;
  const free = freePanels({ columns, rows }, cover).length;
  return free === 0
    ? 0
    : Math.floor((high - head) / step) + (free - 1) * Math.floor(high / step);
};

/** The heading takes this much with its explanation on `lines` lines. */
const headOf = (lines: number): number =>
  HEAD_ROOM + (lines - 1) * HOW_TO * 1.35 - 7;

/** An explanation on a narrow panel may take this many lines. */
const LONG_HOW_TO = 3;

/** How many names find no place in the register, however small it is set. */
export const namesLeftOut = (
  { cover, register }: FoldBack,
  panels: Panels,
  height: number
): number =>
  register
    ? Math.max(
        0,
        register.lines.length -
          linesHeld(
            panels,
            height,
            cover,
            headOf(LONG_HOW_TO),
            LINE_STEP * LEAST_SHRINK
          )
      )
    : 0;

/** The register, panel by panel, as large as its names let it be. */
const Register = ({
  register,
  panels,
  panelWidth,
  panelHeight,
  cover,
  ink,
  muted,
  measure,
  titleFont,
}: {
  register: NonNullable<FoldBack["register"]>;
  panels: Panels;
  panelWidth: number;
  panelHeight: number;
  cover: boolean;
  ink: string;
  muted: string;
  measure: Measure;
  titleFont: string;
}) => {
  const cells = freePanels(panels, cover).map(({ column, row }) => ({
    x: column * panelWidth + PAD,
    y: row * panelHeight + PAD,
  }));
  const [first] = cells;
  if (!first) {
    return null;
  }
  const wide = panelWidth - 2 * PAD;
  const howTo = wrappedTo(register.howTo, wide / HOW_TO, measure);
  const head = headOf(howTo.length);
  const high = panelHeight - 2 * PAD;
  const held = (step: number) =>
    linesHeld(panels, panelHeight * panels.rows, cover, head, step);
  const { length } = register.lines;
  /** How many panels the names go on, the first one shorter by the heading. */
  const panelsFor = (step: number) =>
    Math.ceil((length * step + head) / (Math.floor(high / step) * step));
  let shrink = MOST_GROWTH;
  while (
    shrink > LEAST_SHRINK &&
    (held(LINE_STEP * shrink) < length ||
      // Larger names are no reason to begin another panel.
      (shrink > 1 && panelsFor(LINE_STEP * shrink) > panelsFor(LINE_STEP)))
  ) {
    shrink = Math.max(LEAST_SHRINK, shrink * 0.95);
  }
  const step = LINE_STEP * shrink;
  const text = LINE_TEXT * shrink;
  const places: Cell[] = cells.flatMap((cell, index) => {
    const from = index === 0 ? head : 0;
    return Array.from(
      { length: Math.floor((high - from) / step) },
      (_, line) => ({
        x: cell.x,
        y: cell.y + from + (line + 0.8) * step,
      })
    );
  });
  return (
    <g>
      <text
        fill={ink}
        fontFamily={titleFont}
        fontSize={HEADING}
        x={first.x}
        y={first.y + HEADING * 0.8}
      >
        {register.heading}
      </text>
      <text fill={muted} fontSize={HOW_TO}>
        {howTo.map((line, index) => (
          <tspan
            key={line}
            x={first.x}
            y={first.y + HEADING + 4 + index * HOW_TO * 1.35}
          >
            {line}
          </tspan>
        ))}
      </text>
      {register.lines.map((line, index) => {
        const place = places[index];
        if (!place) {
          return null;
        }
        const { squares, name, years, letter } = line;
        const between = years ? "  " : "";
        const room = wide - LETTER_ROOM - (measure(squares, true) + 1) * text;
        const size = Math.min(
          text,
          room / Math.max(measure(`${name}${between}${years}`), 1)
        );
        return (
          <g key={`${name}:${squares}:${place.x}:${place.y}`}>
            {letter ? (
              <text
                fill={muted}
                fontSize={text}
                fontWeight={600}
                x={place.x}
                y={place.y}
              >
                {letter}
              </text>
            ) : null}
            <text
              fill={ink}
              fontSize={size}
              x={place.x + LETTER_ROOM}
              y={place.y}
            >
              {name}
            </text>
            {years ? (
              <text
                fill={muted}
                fontSize={size}
                x={place.x + LETTER_ROOM + (measure(name) + 0.6) * size}
                y={place.y}
              >
                {years}
              </text>
            ) : null}
            <text
              fill={ink}
              fontSize={text}
              fontWeight={600}
              textAnchor="end"
              x={place.x + wide}
              y={place.y}
            >
              {squares}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/** The whole back, as it is printed: `width` × `height` mm, with its bleed. */
export const FoldBackArt = ({
  back,
  panels,
  width,
  height,
  bleed,
  style,
}: {
  back: FoldBack;
  panels: Panels;
  width: number;
  height: number;
  bleed: number;
  style: PosterStyle;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const panelWidth = width / panels.columns;
  const panelHeight = height / panels.rows;
  const rings = Array.from({ length: RINGS }, (_, index) =>
    mix(style.tone ?? hueOf(index, style.hues), colours.box, 0.25)
  );
  // Deep in every theme: the first colour of the family, darkened.
  const ground = mix(style.tone ?? hueOf(0, style.hues), "#101820", 0.55);
  const onGround = inkOn(ground, "#ffffff", "#101820");
  const wide = panelWidth - 2 * PAD;
  const left = width - panelWidth;
  const bottom = panels.rows === 1 ? bleed : 0;
  const end = panels.columns % 2 === 0;
  const small = Math.max(2.4, panelWidth * 0.034);
  // A cover is a little higher than wide, or as wide as high (A4 across).
  const radius = Math.min(wide / 2, panelHeight * 0.26);
  const title = coverTitle(
    style.title,
    wide,
    // The line under the title and some air stay clear of the rings.
    panelHeight - 2 * PAD - radius - small * 4,
    style.titleMeasure
  );
  return (
    <g
      fontFamily={nameFontOf(style.font)}
      style={{ fontFeatureSettings: "normal" }}
    >
      <rect
        fill={colours.background}
        height={height + 2 * bleed}
        width={width + 2 * bleed}
        x={-bleed}
        y={-bleed}
      />
      {back.register ? (
        <Register
          cover={back.cover}
          ink={colours.ink}
          measure={style.measure}
          muted={colours.muted}
          panelHeight={panelHeight}
          panelWidth={panelWidth}
          panels={panels}
          register={back.register}
          titleFont={POSTER_FONTS[style.font]}
        />
      ) : null}
      {back.cover ? (
        <g>
          <rect
            fill={ground}
            height={panelHeight + bleed + bottom}
            width={panelWidth + bleed}
            x={left}
            y={-bleed}
          />
          <text
            fill={onGround}
            fontFamily={POSTER_FONTS[style.font]}
            fontSize={title.size}
          >
            {title.lines.map((line, index) => (
              <tspan
                // A title may say the same twice; the place makes the key.
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
                x={left + PAD}
                y={
                  PAD +
                  title.size * 0.8 +
                  index * title.size * TITLE_LINE_HEIGHT
                }
              >
                {line}
              </tspan>
            ))}
          </text>
          <text
            fill={mix(onGround, ground, 0.25)}
            fontSize={Math.min(
              small,
              wide / Math.max(style.measure(style.subtitle), 1)
            )}
            x={left + PAD}
            y={
              PAD +
              title.size *
                (0.8 + (title.lines.length - 1) * TITLE_LINE_HEIGHT) +
              small * 2
            }
          >
            {style.subtitle}
          </text>
          <Rings
            hues={rings}
            paper={ground}
            radius={radius}
            x={left + panelWidth / 2}
            y={panelHeight - PAD}
          />
          {end ? (
            <rect
              fill={ground}
              height={panelHeight + bleed + bottom}
              width={panelWidth + bleed}
              x={-bleed}
              y={-bleed}
            />
          ) : null}
          {end && style.credit ? (
            <text
              fill={mix(onGround, ground, 0.35)}
              fontSize={small}
              x={PAD}
              y={panelHeight - PAD}
            >
              {CREDIT}
            </text>
          ) : null}
        </g>
      ) : null}
    </g>
  );
};
