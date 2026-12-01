import type { Sex } from "@tilia/core";
import { MinusIcon, PlusIcon } from "lucide-react";
import { memo } from "react";

import { treeSlot } from "../../../components/morph";
import { PersonAvatar } from "../../../components/person-avatar";
import { useTranslation } from "../../../i18n";
import type { BranchDirection, GraphPerson } from "../model/types";
import { NodeButton, NodeShell } from "./node-shell";
import type { NodeProps } from "./node-shell";
import { setBranch } from "./state";

const SEX_ACCENT: Record<Sex, string> = {
  F: "bg-sex-f",
  M: "bg-sex-m",
  U: "bg-sex-u",
  X: "bg-sex-x",
};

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
      className={`border-border bg-elevated text-muted-foreground hover:bg-muted hover:text-foreground absolute right-3 flex size-6 items-center justify-center rounded-full border shadow-sm before:absolute before:-inset-2.5 before:content-[''] ${BRANCH_POSITION[direction]}`}
      onClick={() => {
        setBranch(direction, person.personId, state === "closed");
      }}
    >
      <Icon aria-hidden="true" className="size-3.5" />
    </button>
  );
};

const FRAME =
  "flex size-full cursor-pointer items-stretch rounded-lg border text-start shadow-sm";
const FOCUS_TONE = "border-primary bg-accent-soft ring-primary/30 ring-2";
const SELECTED = "outline-ring outline-2 outline-offset-2";

const PersonNodeView = ({ node, onFocusPerson }: NodeProps<"person">) => {
  const { t } = useTranslation("graph");
  const { person } = node;
  const name = person.name || t("common:unnamed");
  const label = [
    name,
    person.lifespan,
    person.isFocus ? t("node.focusSuffix") : "",
  ]
    .filter(Boolean)
    .join(", ");
  const tone = person.isFocus ? FOCUS_TONE : "border-border bg-elevated";
  const up = branchState(person.hasHiddenParents, person.parentsExpanded);
  const down = branchState(person.hasHiddenChildren, person.childrenExpanded);
  return (
    <NodeShell box={node.box}>
      <NodeButton
        className={(selected) => `${FRAME} ${tone} ${selected ? SELECTED : ""}`}
        label={label}
        node={node}
        onFocusPerson={onFocusPerson}
      >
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
          <span className="block truncate text-sm leading-tight font-medium">
            {name}
          </span>
          <span className="text-muted-foreground truncate text-xs tabular-nums">
            {person.lifespan || " "}
          </span>
        </span>
      </NodeButton>
      <BranchButton
        direction="up"
        person={person}
        state={up}
        label={t(
          up === "open" ? "node.collapseParents" : "node.expandParents",
          { name }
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
    </NodeShell>
  );
};

export const PersonNode = memo(PersonNodeView);
