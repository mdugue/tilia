import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { cardFrontAt, cardSheet } from "./card-fit";
import type { CardSetup } from "./card-fit";
import type { PaperFit } from "./paper";

const DECEMBER = 11;
const thisMonth = (): number => new Date().getMonth();

/** A card's greeting when none is written: Christmas in December. */
export const useSeasonGreeting = (): string => {
  const { t } = useTranslation("poster");
  const month = useMemo(() => thisMonth(), []);
  return month === DECEMBER ? t("card.christmas") : t("card.greeting");
};

/** The card being made, from its greeting and the look; a poster is none. */
export const useCardSetup = (
  greeting: string | null,
  { folded, foldMarks }: { folded: boolean; foldMarks: boolean }
): CardSetup | null =>
  useMemo(
    () => (greeting === null ? null : { foldMarks, folded, greeting }),
    [greeting, folded, foldMarks]
  );

const SketchLabel = ({
  at: [x, y],
  text,
  turned,
}: {
  at: readonly [number, number];
  text: string;
  turned: boolean;
}) => (
  <text
    dominantBaseline="central"
    fontSize={22}
    textAnchor="middle"
    transform={turned ? `rotate(180 ${x} ${y})` : undefined}
    x={x}
    y={y}
  >
    {text}
  </text>
);

/** The sheet in small: which half is the front, and where it is folded. */
export const SheetSketch = ({
  fit,
  front,
  back,
}: {
  fit: PaperFit;
  front: string;
  back: string;
}) => {
  const sheet = cardSheet(fit, true);
  const [x, y] = cardFrontAt(fit);
  const across = fit.landscape;
  const middleOf = (left: number, top: number) =>
    [left + fit.width / 2, top + fit.height / 2] as const;
  return (
    <svg
      aria-hidden="true"
      className="text-muted-foreground block h-auto w-28 max-w-full"
      viewBox={`-2 -2 ${sheet.width + 4} ${sheet.height + 4}`}
    >
      <rect
        fill="none"
        height={sheet.height}
        stroke="currentColor"
        strokeWidth={1.5}
        width={sheet.width}
      />
      <rect
        fill="currentColor"
        height={fit.height}
        opacity={0.15}
        width={fit.width}
        x={x}
        y={y}
      />
      <line
        stroke="currentColor"
        strokeDasharray="6 4"
        strokeWidth={1.5}
        x1={across ? 0 : fit.width}
        x2={across ? sheet.width : fit.width}
        y1={across ? fit.height : 0}
        y2={across ? fit.height : sheet.height}
      />
      <g fill="currentColor">
        <SketchLabel at={middleOf(x, y)} text={front} turned={false} />
        <SketchLabel at={middleOf(0, 0)} text={back} turned={across} />
      </g>
    </svg>
  );
};
