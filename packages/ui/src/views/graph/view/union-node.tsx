import { formatYear } from "@urahn/core";
import type { FamilyType } from "@urahn/core";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { useLocale, useTranslation } from "../../../i18n";
import type { GraphUnion } from "../model/types";
import { BranchHandle } from "./branch-handle";
import { selectUnion, setUnionBranch, useSelectedUnion } from "./state";

type Glyph = "rings" | "pair" | "dot";

const GLYPHS: Record<FamilyType, Glyph> = {
  civil_union: "rings",
  marriage: "rings",
  unknown: "dot",
  unmarried: "pair",
};

/** Interlocked rings = formal union, two circles = partnership. */
const GLYPH_CIRCLES: Record<Glyph, { cx: number; r: number }[]> = {
  dot: [{ cx: 11, r: 2.5 }],
  pair: [
    { cx: 6.5, r: 3.5 },
    { cx: 15.5, r: 3.5 },
  ],
  rings: [
    { cx: 8, r: 5 },
    { cx: 14, r: 5 },
  ],
};

const UnionGlyph = ({ type }: { type: FamilyType }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 22 14"
    className="h-3.5 w-5.5 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    {GLYPH_CIRCLES[GLYPHS[type]].map((circle) => (
      <circle key={circle.cx} cx={circle.cx} cy="7" r={circle.r} />
    ))}
  </svg>
);

const FRAME =
  "urahn-union border-border bg-elevated text-muted-foreground hover:border-input aria-pressed:text-foreground relative flex size-full flex-col items-center justify-center gap-0.5 rounded-xl border before:absolute before:-inset-1.5 before:content-['']";

/** A union, with the handle of its children. */
export const UnionNode = ({
  partners,
  union,
}: {
  /** The partners' names, joined; empty when none is in the tree. */
  partners: string;
  /** Where children can be hidden, how many are. */
  union: Pick<GraphUnion, "familyId" | "id" | "marriageYear" | "type"> &
    Partial<Pick<GraphUnion, "childrenOpened" | "hiddenChildren">>;
}) => {
  // Shown in the life card.
  const selected = useSelectedUnion() === union.familyId;
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const names = partners || t("node.unknownPartner");
  const year =
    union.marriageYear === null ? null : formatYear(union.marriageYear, locale);
  const { childrenOpened = false, hiddenChildren = 0 } = union;
  return (
    <>
      <CanvasItem
        aria-label={t(
          year === null ? "node.unionLabel" : "node.unionLabelYear",
          {
            partners: names,
            type: t(`domain:familyTitle.${union.type}`),
            year,
          }
        )}
        aria-pressed={selected}
        className={FRAME}
        data-scene="last"
        onClick={() => {
          selectUnion(selected ? null : union.familyId);
        }}
        type="button"
        value={union.id}
      >
        <UnionGlyph type={union.type} />
        {year === null ? null : (
          <span className="text-[0.625rem] leading-none tabular-nums">
            {year}
          </span>
        )}
      </CanvasItem>
      <BranchHandle
        count={hiddenChildren}
        direction="down"
        name={names}
        nodeId={union.id}
        onToggle={(open) => {
          setUnionBranch(union.familyId, open);
        }}
        opened={childrenOpened}
      />
    </>
  );
};
