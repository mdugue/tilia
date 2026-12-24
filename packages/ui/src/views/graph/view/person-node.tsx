import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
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
import { usePale } from "../../family/lit";
import type { CircleSize } from "../../person/circle";
import type { BranchDirection, GraphPerson } from "../model/types";
import { BranchHandle, FAMILY } from "./branch-handle";
import { CircleDots } from "./circle";
import { NodeShell } from "./node-shell";
import type { NodeProps } from "./node-shell";
import { setBranch, setPointed } from "./state";

interface PersonBranchProps {
  direction: BranchDirection;
  person: GraphPerson;
  /** The person's name as their card shows it. */
  name: string;
}

/** A person's parents' or children's handle. */
const PersonBranch = ({ direction, person, name }: PersonBranchProps) => {
  const up = direction === "up";
  const count = up
    ? person.hiddenParents
    : person.hiddenChildren + person.hiddenPartners;
  return (
    <BranchHandle
      closed={up ? person.hasHiddenParents : undefined}
      count={count}
      direction={direction}
      name={name}
      nodeId={person.id}
      onToggle={(open) => {
        setBranch(direction, person.personId, open);
      }}
      opened={up ? person.parentsOpened : person.childrenOpened}
      text={!up && person.hiddenPartners > 0 ? FAMILY : undefined}
    />
  );
};

const FRAME =
  "flex size-full items-center gap-2.5 rounded-xl border ps-2.5 pe-3 text-start";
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
  const pale = usePale(personId);
  const name = person.name || t("common:unnamedPerson");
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
          {...pale}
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
      <PersonBranch direction="up" name={name} person={person} />
      <PersonBranch direction="down" name={name} person={person} />
    </NodeShell>
  );
};

export const PersonNode = memo(PersonNodeView);
