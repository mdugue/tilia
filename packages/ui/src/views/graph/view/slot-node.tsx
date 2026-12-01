import { PlusIcon } from "lucide-react";
import { memo } from "react";
import type { MouseEvent } from "react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { openSlotMenu } from "../../tree/edit";
import { NodeShell } from "./node-shell";
import type { NodeProps } from "./node-shell";

/** A person's frame, but dashed and empty: somebody can stand here. */
const FRAME =
  "border-input text-muted-foreground hover:border-foreground/50 hover:text-foreground flex size-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed bg-transparent px-3 text-sm";

/**
 * An empty place of the tree while it is edited: the plus and who would
 * stand here, like the name on a person's card. A press offers the two
 * ways to fill it, as the edit pages of person and family do: somebody
 * new, or somebody who is in the project already.
 */
const SlotNodeView = ({ node, leaving }: NodeProps<"slot">) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const { slot } = node;
  return (
    <NodeShell box={node.box} leaving={leaving}>
      <CanvasItem
        aria-haspopup="menu"
        aria-label={
          slot.ofPersonId === null
            ? undefined
            : t(`slot.${slot.role}Of`, { name: labels.person(slot.ofPersonId) })
        }
        className={FRAME}
        data-node-id={node.id}
        onClick={(event: MouseEvent) => {
          openSlotMenu(slot, event);
        }}
        type="button"
        value={node.id}
      >
        <PlusIcon aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{t(`slot.${slot.role}`)}</span>
      </CanvasItem>
    </NodeShell>
  );
};

export const SlotNode = memo(SlotNodeView);

/**
 * Where the lines of the focus person and of a further partner would
 * meet: a union nobody has recorded, so nothing to press.
 */
const PendingUnionView = ({ node, leaving }: NodeProps<"union">) => (
  <NodeShell box={node.box} leaving={leaving}>
    <div
      aria-hidden="true"
      className="border-input bg-background size-full rounded-full border border-dashed"
    />
  </NodeShell>
);

export const PendingUnion = memo(PendingUnionView);
