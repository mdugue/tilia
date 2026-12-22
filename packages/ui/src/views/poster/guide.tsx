import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { paperColours } from "./art";
import type { PosterTheme } from "./art";
import type { Hues } from "./colours";
import { MarkArt } from "./draw/mark-art";
import type { PaperColours } from "./ring-art";
import { CORE, RING } from "./rings";
import type { Descent } from "./rings";
import type { SunColouring, SunFan, SunLayout } from "./sun";
import { SunFanArt } from "./sun-art";

/** A fan is a better example with someone married in and an ancestor. */
const score = (fan: SunFan): number =>
  (fan.segments.some((segment) => segment.married) ? 2 : 0) +
  (fan.depth === 2 ? 1 : 0) +
  (fan.segments.some((segment) => segment.strong) ? 1 : 0);

/**
 * How to read the stems, shown on a real fan of the family: one small
 * enough to see whole, deep enough to show children and grandchildren,
 * with someone who married in where there is one.
 */
const exampleOf = (sun: SunLayout): SunFan | undefined => {
  const fits = sun.fans.filter(
    (fan) =>
      fan.depth >= 2 &&
      fan.depth <= 3 &&
      fan.segments.length >= 5 &&
      fan.segments.length <= 24
  );
  return fits.toSorted((a, b) => score(b) - score(a))[0] ?? sun.fans[0];
};

const MARK = 3.6;

/** A numbered dot over the example, matching a sentence below it. */
const Mark = ({ x, y, number }: { x: number; y: number; number: number }) => (
  <g>
    <circle
      cx={x}
      cy={y}
      fill="#d9411f"
      r={MARK}
      stroke="#ffffff"
      strokeWidth={0.8}
    />
    <text
      dominantBaseline="central"
      fill="#ffffff"
      fontSize={MARK * 1.3}
      fontWeight={700}
      textAnchor="middle"
      x={x}
      y={y}
    >
      {number}
    </text>
  </g>
);

const exampleArt = (fan: SunFan, colours: PaperColours) =>
  SunFanArt({ colours, fan });

export const StemsGuide = ({
  sun,
  colouring,
  theme,
  hues,
  tone,
  highlightId,
  descent,
}: {
  sun: SunLayout;
  colouring: SunColouring;
  theme: PosterTheme;
  hues: Hues;
  tone: string | null;
  /** No one's ancestors stand out where this is empty. */
  highlightId: string;
  descent: Descent;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const fan = useMemo(() => exampleOf(sun), [sun]);
  const colours = useMemo(
    () => paperColours(theme, hues, tone),
    [theme, hues, tone]
  );
  const example = useMemo(
    () => fan && exampleArt(fan, colours),
    [fan, colours]
  );
  if (!(fan && example)) {
    return null;
  }
  const children = fan.segments.filter(
    (segment) => segment.depth === 1 && !segment.married
  );
  const [widest] = children.toSorted((a, b) => b.sweep - a.sweep);
  const grandchild = fan.segments.find(
    (segment) => segment.depth === 2 && !segment.married
  );
  const married = fan.segments.find((segment) => segment.married);
  const radius = CORE + fan.depth * RING + 4;
  const steps = [
    {
      at: [fan.x, fan.y - CORE * 0.6] as const,
      text: t("guide.founder", { name: labels.person(fan.founderId) }),
    },
    widest
      ? {
          at: [widest.x, widest.y] as const,
          text: t("guide.width", { name: labels.person(widest.personId) }),
        }
      : null,
    grandchild
      ? {
          at: [grandchild.x, grandchild.y] as const,
          text: t("guide.rings"),
        }
      : null,
    married
      ? {
          at: [married.x, married.y] as const,
          text: `${t("guide.married", { name: labels.person(married.personId) })} ${t(descent === "mother" ? "guide.childrenMother" : "guide.childrenFather")}`,
        }
      : null,
  ].filter((step) => step !== null);
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger className="hover:bg-muted text-foreground -mx-1.5 flex min-h-9 w-full items-center gap-2 rounded-md px-1.5 text-start text-sm font-medium">
        <ChevronRightIcon
          aria-hidden="true"
          className="urahn-disclosure text-muted-foreground size-4 shrink-0"
        />
        {t("guide.title")}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="flex flex-col gap-2 pt-1 text-xs">
          <svg
            aria-label={t("guide.exampleLabel", {
              name: labels.person(fan.founderId),
            })}
            className="bg-background w-full rounded-md"
            role="img"
            viewBox={`${fan.x - radius} ${fan.y - radius} ${2 * radius} ${2 * radius}`}
          >
            <rect
              fill={colours.background}
              height={2 * radius}
              width={2 * radius}
              x={fan.x - radius}
              y={fan.y - radius}
            />
            <MarkArt of={example} />
            {steps.map((step, index) => (
              <Mark
                key={step.text}
                number={index + 1}
                x={step.at[0]}
                y={step.at[1]}
              />
            ))}
          </svg>
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {steps.map((step, index) => (
              <li className="flex gap-2" key={step.text}>
                <span className="bg-destructive text-background grid size-4 shrink-0 place-items-center rounded-full text-[0.625rem] font-bold">
                  {index + 1}
                </span>
                <span>{step.text}</span>
              </li>
            ))}
          </ol>
          <p className="text-muted-foreground m-0">
            {t(`guide.colour.${colouring}`)}
            {highlightId
              ? ` ${t("guide.strong", { name: labels.person(highlightId) })}`
              : null}
          </p>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};
