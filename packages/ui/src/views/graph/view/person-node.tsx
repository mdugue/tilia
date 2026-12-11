import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { memo } from "react";
import type { MouseEvent } from "react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { Morph, TREE_ROOT_SLOT } from "../../../components/morph";
import type { MorphAt } from "../../../components/morph";
import { PersonAvatar } from "../../../components/person-avatar";
import {
  endPreview,
  notePreview,
  personCard,
} from "../../../components/person-card";
import { openPersonMenu } from "../../../components/person-menu";
import { DatesLine } from "../../../components/person-text";
import { useTranslation } from "../../../i18n";
import type { CircleSize } from "../../person/circle";
import type { BranchDirection, GraphPerson } from "../model/types";
import { CircleDots } from "./circle";
import { NodeShell } from "./node-shell";
import type { NodeProps } from "./node-shell";
import { setBranch, setPointed } from "./state";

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
const FAMILY = {
  ...BRANCH.down,
  expand: "node.expandFamily",
  show: "node.showFamily",
} as const;

/*
 * A tooltip trigger starts out as ui-sdk's square icon button; both states
 * set their own width.
 */
const BRANCH_BUTTON =
  "border-border bg-elevated absolute left-1/2 flex -translate-x-1/2 items-center justify-center border before:absolute before:-inset-x-2.5 before:-inset-y-1.5 before:content-['']";
/** Hidden relatives: an arrow and how many there are, in the look of a button. */
const BRANCH_CLOSED =
  "text-foreground h-5.5 w-auto min-w-5.5 gap-0.5 rounded-ui ps-1 pe-1.5 text-xs font-semibold tabular-nums shadow-[0_1px_2px_var(--urahn-shadow-near)] hover:bg-muted";
/** Shown relatives: a quiet bead on the line that folds them away again. */
const BRANCH_OPEN =
  "text-muted-foreground hover:bg-muted hover:text-foreground size-5 rounded-full";

interface BranchButtonProps {
  direction: BranchDirection;
  person: GraphPerson;
  /** The person's name as their card shows it. */
  name: string;
}

/**
 * A branch has a handle where the tree ends (an arrow away from the card
 * and how many relatives it hides) and where it was opened by hand (a bead
 * that folds it away again), nowhere inside what the tree shows by itself.
 */
const BranchButton = ({ direction, person, name }: BranchButtonProps) => {
  const { t } = useTranslation("graph");
  const up = direction === "up";
  const count = up
    ? person.hiddenParents
    : person.hiddenChildren + person.hiddenPartners;
  const closed = up ? person.hasHiddenParents : count > 0;
  const opened = up ? person.parentsOpened : person.childrenOpened;
  if (!(closed || opened)) {
    return null;
  }
  const text = !up && person.hiddenPartners > 0 ? FAMILY : BRANCH[direction];
  // Away from the card while closed, back towards it once opened.
  const Icon = closed === up ? ChevronUpIcon : ChevronDownIcon;
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={t(closed ? text.expand : text.collapse, { name })}
        className={`${BRANCH_BUTTON} ${text.position} ${closed ? BRANCH_CLOSED : BRANCH_OPEN}`}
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
      <TooltipContent side={up ? "top" : "bottom"}>
        {closed ? t(text.show, { count }) : t(text.fold)}
      </TooltipContent>
    </Tooltip>
  );
};

const FRAME =
  "flex size-full cursor-pointer items-center gap-2.5 rounded-xl border ps-2.5 pe-3 text-start";
/** The person the tree is built around: the accent surface and edge. */
const FOCUS_TONE =
  "border-accent bg-accent-soft shadow-[0_0_0_1px_var(--urahn-accent)]";
const PLAIN_TONE = "border-border bg-elevated hover:border-input";

interface PersonNodeProps extends NodeProps<"person"> {
  /** The person's own tree. */
  href: string;
  /** Their circle, while the tree shows it. */
  circle?: CircleSize;
}

const PersonNodeView = ({ node, leaving, href, circle }: PersonNodeProps) => {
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
  // The person the tree is built around: where their profile opens from.
  const at: MorphAt | undefined = person.isFocus
    ? { id: personId, section: "persons", slot: TREE_ROOT_SLOT }
    : undefined;
  const notePlace = () => {
    if (at?.slot) {
      notePreview(personId, at.slot);
    }
  };
  return (
    <NodeShell box={node.box} leaving={leaving} rendered={at !== undefined}>
      {/* A link to this person's tree: a press makes them the focus, and
          resting on it shows the preview every person link has. */}
      <Morph at={at} part="surface">
        <CanvasItem
          aria-current={person.isFocus ? "true" : undefined}
          aria-label={label}
          className={`${FRAME} ${person.isFocus ? FOCUS_TONE : PLAIN_TONE}`}
          data-person-id={personId}
          draggable={false}
          lead={person.isFocus}
          onBlur={() => {
            setPointed("focusedId", node.id, false);
          }}
          onClick={endPreview}
          onFocus={() => {
            setPointed("focusedId", node.id, true);
            notePlace();
          }}
          onPointerEnter={() => {
            setPointed("hoveredId", node.id, true);
            notePlace();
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
            morph={at ? { slot: at.slot } : undefined}
            personId={personId}
            size="md"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            {/* Two lines: given names and surname rarely fit on one. */}
            <Morph at={at} part="title">
              <span className="line-clamp-2 text-sm leading-tight font-medium text-balance">
                {name}
              </span>
            </Morph>
            <DatesLine sex={person.sex} text={person.lifespan} />
          </span>
        </CanvasItem>
      </Morph>
      {circle ? <CircleDots size={circle} /> : null}
      <BranchButton direction="up" name={name} person={person} />
      <BranchButton direction="down" name={name} person={person} />
    </NodeShell>
  );
};

export const PersonNode = memo(PersonNodeView);
