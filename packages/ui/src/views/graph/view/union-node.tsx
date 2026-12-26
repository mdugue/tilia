import type { FamilyType } from "@urahn/core";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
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
  "urahn-union border-border bg-elevated text-muted-foreground hover:border-input aria-pressed:text-foreground relative flex size-full items-center justify-center gap-1 rounded-full border before:absolute before:-inset-2 before:content-['']";

/** A union, with the handle of its children. */
export const UnionNode = ({
  drop,
  isAside = false,
  partners,
  union,
}: {
  /** How far below it the block of the partners ends. */
  drop?: number;
  /** Another marriage stands below: the handle keeps beside the rings. */
  isAside?: boolean;
  /** The partners' names, joined; empty when none is in the tree. */
  partners: string;
  /** Where children can be hidden, how many are. */
  union: Pick<GraphUnion, "familyId" | "id" | "marriageYear" | "type"> &
    Partial<Pick<GraphUnion, "childrenOpened" | "hiddenChildren">>;
}) => {
  // Shown in the life card.
  const selected = useSelectedUnion() === union.familyId;
  const { t } = useTranslation("graph");
  const names = partners || t("node.unknownPartner");
  const { childrenOpened = false, hiddenChildren = 0 } = union;
  return (
    <>
      <CanvasItem
        aria-label={t(
          union.marriageYear === null
            ? "node.unionLabel"
            : "node.unionLabelYear",
          {
            partners: names,
            type: t(`domain:familyTitle.${union.type}`),
            year: union.marriageYear,
          }
        )}
        aria-pressed={selected}
        className={FRAME}
        onClick={() => {
          selectUnion(selected ? null : union.familyId);
        }}
        type="button"
        value={union.id}
      >
        <UnionGlyph type={union.type} />
        {union.marriageYear === null ? null : (
          <span className="text-[0.6875rem] leading-none tabular-nums">
            {union.marriageYear}
          </span>
        )}
      </CanvasItem>
      {hiddenChildren > 0 || childrenOpened ? (
        <BranchHandle
          count={hiddenChildren}
          direction="down"
          drop={drop}
          name={names}
          nodeId={union.id}
          onToggle={(open) => {
            setUnionBranch(union.familyId, open);
          }}
          opened={childrenOpened}
          side={isAside ? "start" : "middle"}
        />
      ) : null}
    </>
  );
};
