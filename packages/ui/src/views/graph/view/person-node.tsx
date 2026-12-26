import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { memo } from "react";
import type { MouseEvent } from "react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { Morph, TREE_ROOT_SLOT } from "../../../components/morph";
import type { MorphAt } from "../../../components/morph";
import {
  endPreview,
  notePreview,
  personCard,
} from "../../../components/person-card";
import { openPersonMenu } from "../../../components/person-menu";
import { useTranslation } from "../../../i18n";
import { usePale } from "../../family/lit";
import { PersonBox, tintStyle } from "../../family/person-box";
import type { BoxDetail } from "../../family/person-size";
import type { Tint } from "../../family/tints";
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

interface PersonNodeProps extends NodeProps<"person"> {
  /** The person's own tree. */
  href: string;
  /** Their circle, while the tree shows it. */
  circle?: CircleSize;
  /** How much of a person there is to see at this zoom. */
  detail: BoxDetail;
  tint: Tint;
}

const PersonNodeView = ({
  node,
  leaving,
  href,
  circle,
  detail,
  tint,
}: PersonNodeProps) => {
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
          className="urahn-card size-full"
          {...pale}
          data-detail={detail}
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
          style={tintStyle(tint)}
          value={node.id}
        >
          <PersonBox
            at={at}
            detail={detail}
            facts={person.lifespan}
            name={name}
            personId={personId}
            sex={person.sex}
          />
        </CanvasItem>
      </Morph>
      {circle && detail === "whole" ? <CircleDots size={circle} /> : null}
      <PersonBranch direction="up" name={name} person={person} />
      <PersonBranch direction="down" name={name} person={person} />
    </NodeShell>
  );
};

export const PersonNode = memo(PersonNodeView);
