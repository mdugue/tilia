import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
import type { BranchDirection } from "../model/types";

/**
 * What differs between a person's two branches. The handle sits just
 * outside the edge the branch's line leaves through, on that line: the
 * card is filled by a name of two lines and the dates.
 */
const BRANCH = {
  down: {
    collapse: "node.collapseChildren",
    expand: "node.expandChildren",
    fold: "card.collapseChildren",
    position: "top-full mt-0.5",
    show: "node.showChildren",
  },
  up: {
    collapse: "node.collapseParents",
    expand: "node.expandParents",
    fold: "card.collapseParents",
    position: "bottom-full mb-0.5",
    show: "node.showParents",
  },
} as const;

/** The children's handle when it also brings in partners. */
export const FAMILY = {
  ...BRANCH.down,
  expand: "node.expandFamily",
  show: "node.showFamily",
} as const;

/*
 * A tooltip trigger starts out as ui-sdk's square icon button; both states
 * set their own width.
 */
const BRANCH_BUTTON =
  "border-border bg-elevated absolute flex -translate-x-1/2 items-center justify-center border before:absolute before:-inset-x-2.5 before:-inset-y-1.5 before:content-['']";
/** Hidden relatives: an arrow and how many there are, in the look of a button. */
const BRANCH_CLOSED =
  "text-foreground h-5.5 w-auto min-w-5.5 gap-0.5 rounded-ui ps-1 pe-1.5 text-xs font-semibold tabular-nums shadow-[0_1px_2px_var(--urahn-shadow-near)] hover:bg-muted";
/** Shown relatives: a quiet bead on the line that folds them away again. */
const BRANCH_OPEN =
  "text-muted-foreground hover:bg-muted hover:text-foreground size-5 rounded-full";

/** Where at its edge a handle sits: a partner's lines pass at the sides. */
const SIDE = {
  end: "left-5/6",
  middle: "left-1/2",
  start: "left-1/6",
} as const;

type BranchText = (typeof BRANCH)[BranchDirection] | typeof FAMILY;

interface BranchHandleProps {
  direction: BranchDirection;
  /** The node the handle belongs to. */
  nodeId: string;
  /** Relatives it would bring in. */
  count: number;
  /** Relatives are hidden; by default when it would bring some in. */
  closed?: boolean;
  /** The branch was opened by hand. */
  opened: boolean;
  /** By default the words of its direction. */
  text?: BranchText;
  /** Who the branch belongs to, for its label. */
  name: string;
  onToggle: (open: boolean) => void;
  /** Aside in a block of partners, where the middle is the union's. */
  side?: keyof typeof SIDE;
  /** So far below its node it sits, in canvas units: under the partner. */
  drop?: number;
}

/**
 * A branch has a handle where the tree ends (an arrow away from the node
 * and how many relatives it hides) and where it was opened by hand (a bead
 * that folds it away again), nowhere inside what the tree shows by itself.
 * A person has one for parents and one for children, a shown union one
 * for its children.
 */
export const BranchHandle = ({
  direction,
  nodeId,
  count,
  closed,
  opened,
  text = BRANCH[direction],
  name,
  onToggle,
  side = "middle",
  drop,
}: BranchHandleProps) => {
  const { t } = useTranslation("graph");
  const hidden = closed ?? count > 0;
  if (!(hidden || opened)) {
    return null;
  }
  const up = direction === "up";
  // Away from the node while hidden, back towards it once opened.
  const Icon = hidden === up ? ChevronUpIcon : ChevronDownIcon;
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={t(hidden ? text.expand : text.collapse, { name })}
        className={`${BRANCH_BUTTON} ${text.position} ${SIDE[side]} ${hidden ? BRANCH_CLOSED : BRANCH_OPEN}`}
        onClick={() => {
          onToggle(hidden);
        }}
        style={drop ? { marginTop: drop } : undefined}
        render={<CanvasItem of={nodeId} value={`${nodeId}:${direction}`} />}
      >
        <Icon
          aria-hidden="true"
          className={hidden ? "text-muted-foreground size-3.5" : "size-3"}
        />
        {hidden && count > 0 ? <span>+{count}</span> : null}
      </TooltipTrigger>
      <TooltipContent side={up ? "top" : "bottom"}>
        {hidden ? t(text.show, { count }) : t(text.fold)}
      </TooltipContent>
    </Tooltip>
  );
};
