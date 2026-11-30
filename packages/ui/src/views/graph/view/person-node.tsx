import type { Sex } from "@tilia/core";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { MinusIcon, PlusIcon } from "lucide-react";
import { memo } from "react";

import { Morph, treeSlot } from "../../../components/morph";
import { PersonAvatar } from "../../../components/person-avatar";
import { useTranslation } from "../../../i18n";
import { SOURCE_HANDLE, TARGET_HANDLE } from "../layout/flow";
import type { PersonFlowNode } from "../layout/flow";
import type { BranchDirection, GraphPerson } from "../model/types";
import { setBranch } from "./state";

const SEX_ACCENT: Record<Sex, string> = {
  F: "bg-sex-f",
  M: "bg-sex-m",
  U: "bg-sex-u",
  X: "bg-sex-x",
};

/** Edges attach here; the handles themselves are never shown or used. */
export const HANDLE_CLASS =
  "pointer-events-none size-px min-h-0 min-w-0 border-0 opacity-0";

const BRANCH_POSITION: Record<BranchDirection, string> = {
  down: "-bottom-3",
  up: "-top-3",
};

type BranchState = "open" | "closed" | "none";

const branchState = (hidden: boolean, expanded: boolean): BranchState => {
  if (hidden) {
    return "closed";
  }
  return expanded ? "open" : "none";
};

interface BranchButtonProps {
  direction: BranchDirection;
  person: GraphPerson;
  state: BranchState;
  label: string;
}

const BranchButton = ({
  direction,
  person,
  state,
  label,
}: BranchButtonProps) => {
  if (state === "none") {
    return null;
  }
  const Icon = state === "open" ? MinusIcon : PlusIcon;
  return (
    <button
      type="button"
      aria-label={label}
      className={`nodrag nopan border-border bg-elevated text-muted-foreground hover:bg-muted hover:text-foreground absolute right-3 flex size-6 items-center justify-center rounded-full border shadow-sm before:absolute before:-inset-2.5 before:content-[''] ${BRANCH_POSITION[direction]}`}
      onClick={(event) => {
        event.stopPropagation();
        setBranch(direction, person.personId, state === "closed", person.id);
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
      }}
    >
      <Icon aria-hidden="true" className="size-3.5" />
    </button>
  );
};

const frameClass = (person: GraphPerson, selected: boolean): string => {
  const tone = person.isFocus
    ? "border-primary bg-accent-soft ring-primary/30 ring-2"
    : "border-border bg-elevated";
  const mark = selected ? "outline-ring outline-2 outline-offset-2" : "";
  return `relative flex h-full w-full cursor-pointer items-stretch rounded-lg border shadow-sm ${tone} ${mark}`;
};

const PersonNodeView = ({ data, selected }: NodeProps<PersonFlowNode>) => {
  const { t } = useTranslation("graph");
  const { person } = data;
  const name = person.name || t("common:unnamed");
  const up = branchState(person.hasHiddenParents, person.parentsExpanded);
  const down = branchState(person.hasHiddenChildren, person.childrenExpanded);
  return (
    <div className={frameClass(person, selected)}>
      <Handle
        id={TARGET_HANDLE}
        type="target"
        position={Position.Top}
        isConnectable={false}
        className={HANDLE_CLASS}
      />
      <span
        aria-hidden="true"
        className={`w-1.5 shrink-0 rounded-l-[calc(var(--radius-lg)-1px)] ${SEX_ACCENT[person.sex]}`}
      />
      <PersonAvatar
        className="ms-2 self-center"
        morph={{ slot: treeSlot(person.id) }}
        personId={person.personId}
        size="md"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-center px-2">
        <Morph
          id={person.personId}
          kind="person"
          part="name"
          slot={treeSlot(person.id)}
        >
          <span className="block truncate text-sm leading-tight font-medium">
            {name}
          </span>
        </Morph>
        <span className="text-muted-foreground truncate text-xs tabular-nums">
          {person.lifespan || " "}
        </span>
      </span>
      <BranchButton
        direction="up"
        person={person}
        state={up}
        label={t(
          up === "open" ? "node.collapseParents" : "node.expandParents",
          {
            name,
          }
        )}
      />
      <BranchButton
        direction="down"
        person={person}
        state={down}
        label={t(
          down === "open" ? "node.collapseChildren" : "node.expandChildren",
          { name }
        )}
      />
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

export const PersonNode = memo(PersonNodeView);
