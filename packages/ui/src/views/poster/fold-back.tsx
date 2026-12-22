import { nameFontOf, paperColours, POSTER_FONTS } from "./art";
import type { PosterStyle } from "./art";
import {
  HEADING,
  HOW_TO,
  HOW_TO_STEP,
  LETTER_ROOM,
  LINE_STEP,
  LINE_TEXT,
  PAD,
  placeBack,
  WRITE_STEP,
} from "./back-parts";
import type {
  Cell,
  EntryPart,
  FoldBack,
  PlacedEntries,
  PlacedRegister,
} from "./back-parts";
import { mix } from "./colours";
import { FoldCover } from "./fold-cover";
import type { Measure } from "./metrics";
import type { Panels } from "./paper";

/*
 * The back of a folded plan. Folded as the steps say, the panel at the top
 * right lies outside and is the cover; with an even number of columns the
 * one at the top left is the outside of the other end. The panels between
 * and below carry what `back-parts.ts` puts on them.
 */

/** What the parts are drawn with. */
interface Pens {
  ink: string;
  muted: string;
  /** A line to write on. */
  rule: string;
  measure: Measure;
  titleFont: string;
  wide: number;
}

/** A part's heading, with its explanation under it. */
const PartHead = ({
  at,
  heading,
  howTo,
  pens: { ink, muted, titleFont },
}: {
  at: Cell;
  heading: string;
  howTo: readonly string[];
  pens: Pens;
}) => (
  <g>
    <text
      fill={ink}
      fontFamily={titleFont}
      fontSize={HEADING}
      x={at.x}
      y={at.y + HEADING * 0.8}
    >
      {heading}
    </text>
    <text fill={muted} fontSize={HOW_TO}>
      {howTo.map((line, index) => (
        <tspan key={line} x={at.x} y={at.y + HEADING + 4 + index * HOW_TO_STEP}>
          {line}
        </tspan>
      ))}
    </text>
  </g>
);

/** The register, panel by panel, as large as its names let it be. */
const Register = ({
  register,
  placed: { cells, howTo, places, text },
  pens,
}: {
  register: NonNullable<FoldBack["register"]>;
  placed: PlacedRegister;
  pens: Pens;
}) => {
  const [first] = cells;
  if (!first) {
    return null;
  }
  const { ink, measure, muted, wide } = pens;
  return (
    <g>
      <PartHead
        at={first}
        heading={register.heading}
        howTo={howTo}
        pens={pens}
      />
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

/** A line for the pen, from `from` to the panel's inner edge. */
const Ruled = ({
  from,
  to,
  y,
  colour,
}: {
  from: number;
  to: number;
  y: number;
  colour: string;
}) => (
  <line stroke={colour} strokeWidth={0.2} x1={from} x2={to} y1={y} y2={y} />
);

/**
 * The entries of a part under their names: facts to read, or, where they
 * are `written`, a word each with a line to write on after it.
 */
const Entries = ({
  part,
  placed: { entries, head, howTo },
  pens,
  written = false,
}: {
  part: EntryPart;
  placed: PlacedEntries;
  pens: Pens;
  written?: boolean;
}) => {
  const { ink, measure, muted, rule, wide } = pens;
  const step = written ? WRITE_STEP : LINE_STEP;
  return (
    <g>
      <PartHead at={head} heading={part.heading} howTo={howTo} pens={pens} />
      {entries.map(({ entry: { name, squares, years }, lines, x, y }) => {
        const foot = y + LINE_TEXT;
        const room = wide - (measure(squares, true) + 1) * LINE_TEXT;
        const shown = written && years ? `${name}  ${years}` : name;
        return (
          <g key={`${x}:${y}`}>
            <text
              fill={ink}
              fontSize={Math.min(
                LINE_TEXT,
                room / Math.max(measure(shown, true), 1)
              )}
              fontWeight={600}
              x={x}
              y={foot}
            >
              {shown}
            </text>
            <text
              fill={ink}
              fontSize={LINE_TEXT}
              fontWeight={600}
              textAnchor="end"
              x={x + wide}
              y={foot}
            >
              {squares}
            </text>
            {lines.map((line, index) => {
              const base = foot + (index + 1) * step;
              return (
                <g key={`${line}:${base}`}>
                  <text fill={muted} fontSize={LINE_TEXT} x={x} y={base}>
                    {line}
                  </text>
                  {written ? (
                    <Ruled
                      colour={rule}
                      from={x + (measure(line) + 0.6) * LINE_TEXT}
                      to={x + wide}
                      y={base + 0.6}
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

/** Panels ruled to write on, the first one under a heading. */
const Notes = ({
  cells,
  heading,
  high,
  pens,
}: {
  cells: readonly Cell[];
  heading: string;
  high: number;
  pens: Pens;
}) => (
  <g>
    {cells.map((cell, index) => {
      const from = index === 0 ? HEADING + WRITE_STEP : WRITE_STEP;
      const count = Math.floor((high - from) / WRITE_STEP) + 1;
      return (
        <g key={`${cell.x}:${cell.y}`}>
          {index === 0 ? (
            <PartHead at={cell} heading={heading} howTo={[]} pens={pens} />
          ) : null}
          {Array.from({ length: Math.max(0, count) }, (_, line) => (
            <Ruled
              colour={pens.rule}
              from={cell.x}
              key={line}
              to={cell.x + pens.wide}
              y={cell.y + from + line * WRITE_STEP}
            />
          ))}
        </g>
      );
    })}
  </g>
);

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
  const wide = panelWidth - 2 * PAD;
  const pens: Pens = {
    ink: colours.ink,
    measure: style.measure,
    muted: colours.muted,
    rule: mix(colours.muted, colours.background, 0.35),
    titleFont: POSTER_FONTS[style.font],
    wide,
  };
  const placed = placeBack(back, panels, { height, width }, style.measure);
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
      {back.register && placed.register ? (
        <Register
          pens={pens}
          placed={placed.register}
          register={back.register}
        />
      ) : null}
      {back.gaps && placed.gaps ? (
        <Entries part={back.gaps} pens={pens} placed={placed.gaps} written />
      ) : null}
      {back.lives && placed.lives ? (
        <Entries part={back.lives} pens={pens} placed={placed.lives} />
      ) : null}
      {back.notes ? (
        <Notes
          cells={placed.notes}
          heading={back.notes.heading}
          high={placed.high}
          pens={pens}
        />
      ) : null}
      {back.cover ? (
        <FoldCover
          back={back}
          bleed={bleed}
          height={height}
          panels={panels}
          style={style}
          width={width}
        />
      ) : null}
    </g>
  );
};
