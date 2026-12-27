import { createContext, use, useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/*
 * The header and the toolbar of the family stand still while the lens under
 * them changes: they belong to the section, not to a lens. What a lens has to
 * say there goes into one of these slots.
 */

export type BarSlot = "actions" | "count" | "filter" | "rows";

interface Slots {
  nodes: Partial<Record<BarSlot, HTMLElement | null>>;
  setNode: (slot: BarSlot, node: HTMLElement | null) => void;
}

const SlotsContext = createContext<Slots | null>(null);

export const BarSlots = ({ children }: { children: ReactNode }) => {
  const [nodes, setNodes] = useState<Slots["nodes"]>({});
  const setNode = useCallback((slot: BarSlot, node: HTMLElement | null) => {
    setNodes((before) => ({ ...before, [slot]: node }));
  }, []);
  const slots = useMemo(() => ({ nodes, setNode }), [nodes, setNode]);
  return <SlotsContext value={slots}>{children}</SlotsContext>;
};

/** Where a slot is in the header or the toolbar. */
export const BarPlace = ({ slot }: { slot: BarSlot }) => {
  const setNode = use(SlotsContext)?.setNode;
  const place = useCallback(
    (node: HTMLElement | null) => {
      setNode?.(slot, node);
    },
    [setNode, slot]
  );
  return <span className="contents" ref={place} />;
};

/** What the lens puts there. */
export const InBar = ({
  children,
  slot,
}: {
  children: ReactNode;
  slot: BarSlot;
}) => {
  const node = use(SlotsContext)?.nodes[slot];
  return node ? createPortal(children, node) : null;
};
