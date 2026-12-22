import { useId } from "react";

import { CREDIT, POSTER_FONTS, paperColours, TITLE_LINE_HEIGHT } from "./art";
import type { PosterStyle } from "./art";
import { PAD } from "./back-parts";
import type { CoverGround, FoldBack } from "./back-parts";
import { hueOf, inkOn, mix } from "./colours";
import { contoursOf } from "./contours";
import type { SheetBox } from "./export";
import { fittedSize, wrappedTo } from "./metrics";
import type { Measure } from "./metrics";
import { panelSize } from "./paper";
import type { Panels } from "./paper";

/*
 * The cover of a folded plan: its title, who it is for, and a quiet motif
 * in the lower half. With an even number of columns the other outside
 * panel is part of it.
 */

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

/** A dedication's height as a share of the panel's width, and the room it takes. */
const DEDICATION_SHARE = 0.062;
const DEDICATION_DROP = 2;

const DARK = "#101820";

/** The cover's paper: the family's first colour darkened, as it is, or the sheet's own. */
const groundOf = (
  ground: CoverGround,
  hue: string,
  colours: ReturnType<typeof paperColours>
): string => {
  if (ground === "paper") {
    return colours.background;
  }
  return mix(hue, DARK, ground === "deep" ? 0.55 : 0.12);
};

/** Lines around a middle low on the right, running off the cover's edges. */
const LINES = 13;
const LINES_ACROSS = 0.78;
const LINES_DOWN = 0.82;
const LINE_WIDTH = 0.22;
/** A capital's height as a share of its size. */
const CAPITAL = 0.7;

/** The letter's height as a share of the panel's shorter side. */
const LETTER_SHARE = 0.42;

/** The panel the cover is on, at the sheet's upper right, with the bleed around it. */
export const coverBox = (
  panels: Panels,
  sheet: { width: number; height: number },
  bleed: number
): SheetBox => {
  const panel = panelSize(panels, sheet);
  return {
    height: panel.height + bleed + (panels.rows === 1 ? bleed : 0),
    left: sheet.width - panel.width,
    top: -bleed,
    width: panel.width + bleed,
  };
};

/** The whole cover: its panel, and the outside of the other end. */
export const FoldCover = ({
  back: { coverLook, dedication },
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
  const clip = useId();
  const colours = paperColours(style.theme, style.hues, style.tone);
  const hue = style.tone ?? hueOf(0, style.hues);
  const ground = groundOf(coverLook.ground, hue, colours);
  const onGround =
    coverLook.ground === "paper" ? colours.ink : inkOn(ground, "#ffffff", DARK);
  // On paper the motif takes the family's colour; on colour it is a paler shade of it.
  const quiet =
    coverLook.ground === "paper"
      ? mix(hue, ground, 0.45)
      : mix(onGround, ground, 0.72);
  const { height: panelHeight, width: panelWidth } = panelSize(panels, {
    height,
    width,
  });
  const box = coverBox(panels, { height, width }, bleed);
  const wide = panelWidth - 2 * PAD;
  const { left } = box;
  const end = panels.columns % 2 === 0;
  const small = Math.max(2.4, panelWidth * 0.034);
  const letter = Math.min(panelWidth, panelHeight) * LETTER_SHARE;
  const kept = { letter: letter * CAPITAL, lines: panelHeight * 0.3, none: 0 };
  const dedicated = fittedSize(
    dedication,
    panelWidth * DEDICATION_SHARE,
    wide,
    style.titleMeasure
  );
  const title = coverTitle(
    style.title,
    wide,
    // The lines under the title and some air stay clear of the motif.
    panelHeight -
      2 * PAD -
      kept[coverLook.motif] -
      small * 4 -
      (dedication ? dedicated * DEDICATION_DROP : 0),
    style.titleMeasure
  );
  const underTitle =
    PAD +
    title.size * (0.8 + (title.lines.length - 1) * TITLE_LINE_HEIGHT) +
    small * 2;
  const panel = { height: box.height, width: box.width, y: box.top };
  return (
    <g>
      <rect {...panel} fill={ground} x={left} />
      {coverLook.motif === "lines" ? (
        <g>
          <clipPath id={clip}>
            <rect {...panel} x={left} />
          </clipPath>
          {contoursOf(coverLook.seed, {
            count: LINES,
            radius: Math.min(panelHeight * 0.42, panelWidth * 0.72),
            x: left + panelWidth * LINES_ACROSS,
            y: panelHeight * LINES_DOWN + (panels.rows === 1 ? bleed : 0),
          }).map((path, index) => (
            <path
              // On each line: the drawing's painter cuts shapes, not groups.
              clipPath={`url(#${clip})`}
              d={path}
              fill="none"
              key={path}
              // Further out the lines fade, so the title stands on calm ground.
              stroke={mix(quiet, ground, (index / LINES) * 0.75)}
              strokeWidth={LINE_WIDTH}
            />
          ))}
        </g>
      ) : null}
      {coverLook.motif === "letter" && coverLook.letter ? (
        <text
          fill={quiet}
          fontFamily={POSTER_FONTS[style.font]}
          fontSize={letter}
          textAnchor="end"
          x={left + panelWidth - PAD}
          y={panelHeight - PAD}
        >
          {coverLook.letter}
        </text>
      ) : null}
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
            y={PAD + title.size * 0.8 + index * title.size * TITLE_LINE_HEIGHT}
          >
            {line}
          </tspan>
        ))}
      </text>
      <text
        fill={mix(onGround, ground, 0.25)}
        fontSize={fittedSize(style.subtitle, small, wide, style.measure)}
        x={left + PAD}
        y={underTitle}
      >
        {style.subtitle}
      </text>
      {dedication ? (
        <text
          fill={onGround}
          fontFamily={POSTER_FONTS[style.font]}
          fontSize={dedicated}
          fontStyle="italic"
          x={left + PAD}
          y={underTitle + dedicated * DEDICATION_DROP * 0.85}
        >
          {dedication}
        </text>
      ) : null}
      {end ? <rect {...panel} fill={ground} x={-bleed} /> : null}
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
  );
};
