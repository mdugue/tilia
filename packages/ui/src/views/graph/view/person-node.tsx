import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { memo } from "react";
import type { MouseEvent } from "react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { treeSlot } from "../../../components/morph";
import { PersonAvatar } from "../../../components/person-avatar";
import { endPreview, personCard } from "../../../components/person-card";
import { openPersonMenu } from "../../../components/person-menu";
import { DatesLine } from "../../../components/person-text";
import { useTranslation } from "../../../i18n";
import type { BranchDirection, GraphPerson } from "../model/types";
import { NodeShell } from "./node-shell";
import type { NodeProps } from "./node-shell";
import { setBranch, setPointed } from "./state";

/**
 * Just outside the edge the branch's line leaves through, on that line:
 * the card is filled by a name of two lines and the dates.
 */
const BRANCH_POSITION: Record<BranchDirection, string> = {
  down: "top-full mt-0.5",
  up: "bottom-full mb-0.5",
};

/** Points away from the card. */
const OUTWARD: Record<BranchDirection, LucideIcon> = {
  down: ChevronDownIcon,
  up: ChevronUpIcon,
};

const INWARD: Record<BranchDirection, LucideIcon> = {
  down: ChevronUpIcon,
  up: ChevronDownIcon,
};

type BranchState = "open" | "closed" | "none";

/**
 * A branch has a handle where the tree ends ("closed") and where it was
 * opened by hand ("open"), nowhere inside what the tree shows by itself.
 */
const branchState = (hidden: boolean, opened: boolean): BranchState => {
  if (hidden) {
    return "closed";
  }
  return opened ? "open" : "none";
};

/*
 * A tooltip trigger starts out as ui-sdk's square icon button; both states
 * set their own width.
 */
const BRANCH_BUTTON =
  "border-border bg-elevated absolute left-1/2 flex -translate-x-1/2 items-center justify-center border before:absolute before:-inset-x-2.5 before:-inset-y-1.5 before:content-['']";
/** Hidden relatives: an arrow and how many there are, in the look of a button. */
const BRANCH_CLOSED =
  "text-foreground h-5.5 w-auto min-w-5.5 gap-0.5 rounded-ui ps-1 pe-1.5 text-xs font-semibold tabular-nums shadow-[0_1px_2px_var(--tilia-shadow-near)] hover:bg-muted";
/** Shown relatives: a quiet bead on the line that folds them away again. */
const BRANCH_OPEN =
  "text-muted-foreground hover:bg-muted hover:text-foreground size-5 rounded-full";

interface BranchButtonProps {
  direction: BranchDirection;
  person: GraphPerson;
  state: BranchState;
  /** Hidden relatives a press brings in; 0 leaves the number out. */
  count: number;
  label: string;
  /** Says in words what a press does, with the number where one is shown. */
  hint: string;
}

const BranchButton = ({
  direction,
  person,
  state,
  count,
  label,
  hint,
}: BranchButtonProps) => {
  if (state === "none") {
    return null;
  }
  const closed = state === "closed";
  const Icon = (closed ? OUTWARD : INWARD)[direction];
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={label}
        className={`${BRANCH_BUTTON} ${BRANCH_POSITION[direction]} ${closed ? BRANCH_CLOSED : BRANCH_OPEN}`}
        onClick={() => {
          setBranch(direction, person.personId, closed);
        }}
        render={
          <CanvasItem of={person.id} value={`${person.id}:${direction}`} />
        }
      >
        <Icon
          aria-hidden="true"
          className={closed ? "text-muted-foreground size-3.5" : "size-3"}
        />
        {closed && count > 0 ? `+${count}` : null}
      </TooltipTrigger>
      <TooltipContent side={direction === "up" ? "top" : "bottom"}>
        {hint}
      </TooltipContent>
    </Tooltip>
  );
};

const FRAME =
  "flex size-full cursor-pointer items-center gap-2.5 rounded-xl border ps-2.5 pe-3 text-start";
/** The person the tree is built around: the accent surface and edge. */
const FOCUS_TONE =
  "border-accent bg-accent-soft shadow-[0_0_0_1px_var(--tilia-accent)]";
const PLAIN_TONE = "border-border bg-elevated hover:border-input";

interface PersonNodeProps extends NodeProps<"person"> {
  /** The person's own tree. */
  href: string;
  /** The parents' / children's branch was opened by hand. */
  upOpened: boolean;
  downOpened: boolean;
}

const PersonNodeView = ({
  node,
  leaving,
  href,
  upOpened,
  downOpened,
}: PersonNodeProps) => {
  const { t } = useTranslation("graph");
  const { person } = node;
  const { personId } = person;
  const name = person.name || t("common:unnamed");
  const label = [
    name,
    person.lifespan,
    person.isFocus ? t("node.focusSuffix") : "",
  ]
    .filter(Boolean)
    .join(", ");
  const up = branchState(person.hasHiddenParents, upOpened);
  const down = branchState(person.hiddenChildren > 0, downOpened);
  return (
    <NodeShell box={node.box} leaving={leaving}>
      {/* A link to this person's tree: a press makes them the focus, and
          resting on it shows the preview every person link has. */}
      <CanvasItem
        aria-current={person.isFocus ? "true" : undefined}
        aria-label={label}
        className={`${FRAME} ${person.isFocus ? FOCUS_TONE : PLAIN_TONE}`}
        data-node-id={node.id}
        data-person-id={personId}
        draggable={false}
        lead={person.isFocus}
        onBlur={() => {
          setPointed("focusedId", node.id, false);
        }}
        onClick={endPreview}
        onFocus={() => {
          setPointed("focusedId", node.id, true);
        }}
        onPointerEnter={() => {
          setPointed("hoveredId", node.id, true);
        }}
        onPointerLeave={() => {
          setPointed("hoveredId", node.id, false);
        }}
        onContextMenu={(event: MouseEvent) => {
          openPersonMenu(personId, event);
        }}
        render={
          <HoverCardTrigger
            controller={personCard}
            href={href}
            payload={personId}
          />
        }
        value={node.id}
      >
        <PersonAvatar
          morph={{ slot: treeSlot(person.id) }}
          personId={personId}
          size="md"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          {/* Two lines: given names and surname rarely fit on one. */}
          <span className="line-clamp-2 text-sm leading-tight font-medium text-balance">
            {name}
          </span>
          <DatesLine sex={person.sex} text={person.lifespan} />
        </span>
      </CanvasItem>
      <BranchButton
        count={person.hiddenParents}
        hint={
          up === "open"
            ? t("card.collapseParents")
            : t("node.showParents", { count: person.hiddenParents })
        }
        direction="up"
        person={person}
        state={up}
        label={t(
          up === "open" ? "node.collapseParents" : "node.expandParents",
          { name }
        )}
      />
      <BranchButton
        count={person.hiddenChildren}
        hint={
          down === "open"
            ? t("card.collapseChildren")
            : t("node.showChildren", { count: person.hiddenChildren })
        }
        direction="down"
        person={person}
        state={down}
        label={t(
          down === "open" ? "node.collapseChildren" : "node.expandChildren",
          { name }
        )}
      />
    </NodeShell>
  );
};

export const PersonNode = memo(PersonNodeView);
