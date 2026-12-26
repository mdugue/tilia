import { PlusIcon } from "lucide-react";

import { CanvasItem } from "../../../components/canvas/canvas-parts";

/** A person's frame, but dashed and empty: somebody can stand here. */
const FRAME =
  "border-input text-muted-foreground hover:border-foreground/50 hover:text-foreground flex size-full items-center justify-center gap-1.5 rounded-xl border border-dashed bg-transparent px-3 text-sm";

/**
 * An empty place of a tree while it is edited: the plus and who would stand
 * here, like the name on a person's card. A press offers the two ways to
 * fill it: somebody new, or somebody who is in the project already.
 */
export const EmptyPlace = ({
  label,
  word,
  value,
  onFill,
}: {
  /** Read out: whom somebody is added to, and as what. */
  label: string | undefined;
  /** Who would stand here. */
  word: string;
  /** The key of its part. */
  value: string;
  onFill: () => void;
}) => (
  <CanvasItem
    aria-haspopup="dialog"
    aria-label={label}
    className={FRAME}
    onClick={onFill}
    type="button"
    value={value}
  >
    <PlusIcon aria-hidden="true" className="size-4 shrink-0" />
    <span className="truncate">{word}</span>
  </CanvasItem>
);
