import type { FamilyType } from "@tilia/core";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { memo } from "react";

import { SOURCE_HANDLE, TARGET_HANDLE } from "../layout/flow";
import type { UnionFlowNode } from "../layout/flow";
import { HANDLE_CLASS } from "./person-node";

type Glyph = "rings" | "pair" | "dot";

const GLYPHS: Record<FamilyType, Glyph> = {
  civil_union: "rings",
  marriage: "rings",
  partnership: "pair",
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

export const UnionGlyph = ({ type }: { type: FamilyType }) => (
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

const UnionNodeView = ({ data, selected }: NodeProps<UnionFlowNode>) => {
  const { union } = data;
  return (
    <div
      className={`border-border bg-elevated text-muted-foreground flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-full border shadow-sm ${selected ? "outline-ring text-foreground outline-2 outline-offset-2" : ""}`}
    >
      <Handle
        id={TARGET_HANDLE}
        type="target"
        position={Position.Top}
        isConnectable={false}
        className={HANDLE_CLASS}
      />
      <UnionGlyph type={union.type} />
      {union.marriageYear === null ? null : (
        <span className="text-[0.625rem] leading-none tabular-nums">
          {union.marriageYear}
        </span>
      )}
      <Handle
        id={SOURCE_HANDLE}
        type="source"
        position={Position.Bottom}
        isConnectable={false}
        className={HANDLE_CLASS}
      />
    </div>
  );
};

export const UnionNode = memo(UnionNodeView);
