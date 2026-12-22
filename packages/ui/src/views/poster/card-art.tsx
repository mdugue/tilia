/** @jsxImportSource ./draw */
import {
  alignedX,
  CREDIT,
  CREDIT_FONT,
  Drawing,
  FrameArt,
  paperColours,
  POSTER_FONTS,
  TITLE_LINE_HEIGHT,
  titleAlignOf,
  titleLines,
} from "./art";
import type { PosterStyle } from "./art";
import { CARD_MARGIN, cardFrontAt, cardSheet, greetingBand } from "./card-fit";
import type { TitleAlign } from "./fan";
import type { PosterLayout } from "./layout";
import type { Measure } from "./metrics";
import type { PaperFit } from "./paper";

const GREETING_SIZE = 13;
const LINE_SIZE = 4.2;

/** The greeting, as large as it fits, and the line under it. */
const Greeting = ({
  greeting,
  line,
  top,
  width,
  ink,
  muted,
  measure,
  align,
}: {
  greeting: string;
  line: string;
  /** Where the band of the greeting starts. */
  top: number;
  width: number;
  ink: string;
  muted: string;
  measure: Measure;
  /** Centred, or flush on the free side of a turned fan. */
  align: TitleAlign;
}) => {
  const room = width - 2 * CARD_MARGIN;
  const { lines, fontSize } = titleLines(
    greeting,
    room,
    measure,
    GREETING_SIZE,
    align !== "middle"
  );
  const step = fontSize * TITLE_LINE_HEIGHT;
  const last = top + fontSize + (lines.length - 1) * step;
  const x = alignedX(align, CARD_MARGIN, width - CARD_MARGIN);
  return (
    <>
      <text fill={ink} fontSize={fontSize} textAnchor={align}>
        {lines.map((text, index) => (
          <tspan x={x} y={top + fontSize + index * step}>
            {text}
          </tspan>
        ))}
      </text>
      {line ? (
        <text
          fill={muted}
          fontSize={LINE_SIZE}
          textAnchor={align}
          x={x}
          y={last + LINE_SIZE * 2}
        >
          {line}
        </text>
      ) : null}
    </>
  );
};

/** The front of a card of `fit`: greeting, line and the drawing below. */
export const CardFront = ({
  fit,
  greeting,
  layout,
  style,
}: {
  fit: PaperFit;
  greeting: string;
  layout: PosterLayout;
  style: PosterStyle;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const { width, height, scale } = fit;
  // Greeting and drawing stay together, the pair centred on the card.
  const drawn = layout.height * scale;
  const band = greetingBand(layout);
  const room = height - 2 * CARD_MARGIN - band - drawn;
  const top = CARD_MARGIN + Math.max(0, room / 2);
  const left = (width - layout.width * scale) / 2;
  const down = top + band;
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect fill={colours.background} height={height} width={width} />
      {style.frame ? (
        <FrameArt colour={colours.muted} height={height} width={width} />
      ) : null}
      <Greeting
        align={titleAlignOf(layout)}
        greeting={greeting}
        ink={colours.ink}
        line={style.title}
        measure={style.titleMeasure}
        muted={colours.muted}
        top={top}
        width={width}
      />
      <g transform={`translate(${left} ${down}) scale(${scale})`}>
        <Drawing
          font={style.font}
          marks={false}
          scale={scale}
          words={style.words}
          bridges={style.bridges}
          ties={style.ties}
          hues={style.hues}
          tone={style.tone}
          layout={layout}
          marked={style.marked}
          measure={style.measure}
          boxStyle={style.boxStyle}
          bands={style.bands}
          theme={style.theme}
        />
      </g>
    </g>
  );
};

/** The back of the card: the credit at its foot, or nothing. */
const CardBack = ({ fit, style }: { fit: PaperFit; style: PosterStyle }) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect fill={colours.background} height={fit.height} width={fit.width} />
      {style.credit ? (
        <text
          fill={colours.muted}
          fontSize={CREDIT_FONT * 1.2}
          textAnchor="middle"
          x={fit.width / 2}
          y={fit.height - CARD_MARGIN}
        >
          {CREDIT}
        </text>
      ) : null}
    </g>
  );
};

/**
 * Where a fold mark starts and ends, from the edge of the sheet: a home
 * printer leaves the outer few millimetres blank, so the mark reaches in.
 */
const FOLD_MARK: readonly [number, number] = [2, 9];
const FOLD_MARK_WIDTH = 0.25;

/** Short lines at both ends of the fold, so it is folded straight. */
const FoldMarks = ({ fit, colour }: { fit: PaperFit; colour: string }) => {
  const [from, to] = FOLD_MARK;
  const sheet = cardSheet(fit, true);
  // A card that is across folds along the middle of an upright sheet.
  const marks: readonly (readonly [number, number, number, number])[] =
    fit.landscape
      ? [
          [from, fit.height, to, fit.height],
          [sheet.width - from, fit.height, sheet.width - to, fit.height],
        ]
      : [
          [fit.width, from, fit.width, to],
          [fit.width, sheet.height - from, fit.width, sheet.height - to],
        ];
  return (
    <g stroke={colour} strokeWidth={FOLD_MARK_WIDTH}>
      {marks.map(([x1, y1, x2, y2]) => (
        <line x1={x1} x2={x2} y1={y1} y2={y2} />
      ))}
    </g>
  );
};

/**
 * The sheet as it is printed. Folded, an A4 sheet: front and back side by
 * side, so that folded once the front is outside; a card that is across
 * folds at the top, so its back stands upside down above the front.
 * Otherwise the front alone.
 */
export const CardSheetArt = (props: {
  fit: PaperFit;
  greeting: string;
  layout: PosterLayout;
  style: PosterStyle;
  folded: boolean;
  foldMarks: boolean;
}) => {
  const { fit, style, folded, foldMarks, ...front } = props;
  if (!folded) {
    return <CardFront {...front} fit={fit} style={style} />;
  }
  const back = fit.landscape
    ? `rotate(180 ${fit.width / 2} ${fit.height / 2})`
    : undefined;
  const [x, y] = cardFrontAt(fit);
  const colours = paperColours(style.theme, style.hues, style.tone);
  return (
    <>
      <g transform={back}>
        <CardBack fit={fit} style={style} />
      </g>
      <g transform={`translate(${x} ${y})`}>
        <CardFront {...front} fit={fit} style={style} />
      </g>
      {foldMarks ? <FoldMarks colour={colours.muted} fit={fit} /> : null}
    </>
  );
};
