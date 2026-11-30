import { useReactFlow } from "@xyflow/react";
import type { KeyboardEvent, RefObject } from "react";

import { markMorph, treeSlot } from "../../../components/morph";
import { navigate } from "../../../state/router";
import type { GraphFlowNode } from "../layout/flow";
import { neighbourInDirection } from "../layout/navigate";
import type { Direction } from "../layout/navigate";
import type { GraphLayout } from "../layout/types";
import { selectionOf } from "./selection";
import { selectInGraph } from "./state";

const ARROWS: Record<string, Direction> = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
};

const RENDER_DELAY_MS = 60;

/** The node whose wrapper (not a control inside it) has keyboard focus. */
const focusedNodeId = (event: KeyboardEvent<HTMLDivElement>): string | null => {
  const { target } = event;
  if (
    target instanceof HTMLElement &&
    target.classList.contains("react-flow__node")
  ) {
    return target.dataset.id ?? null;
  }
  return null;
};

const focusElement = (root: HTMLElement | null, nodeId: string): boolean => {
  const element = root?.querySelector<HTMLElement>(
    `.react-flow__node[data-id="${CSS.escape(nodeId)}"]`
  );
  element?.focus();
  return Boolean(element);
};

interface KeyboardOptions {
  layout: GraphLayout;
  nodes: ReadonlyMap<string, GraphFlowNode>;
  rootRef: RefObject<HTMLDivElement | null>;
  onFocusPerson: (personId: string) => void;
}

/**
 * Arrow keys move between nodes by geometry, Enter opens the person (or
 * selects the union), Space selects, F re-centres on the person.
 */
export const useGraphKeyboard = ({
  layout,
  nodes,
  rootRef,
  onFocusPerson,
}: KeyboardOptions): ((event: KeyboardEvent<HTMLDivElement>) => void) => {
  const flow = useReactFlow();

  const moveFocus = (fromId: string, direction: Direction): void => {
    const nextId = neighbourInDirection(layout.nodes, fromId, direction);
    const box = layout.nodes.find((node) => node.id === nextId);
    if (!nextId || !box || focusElement(rootRef.current, nextId)) {
      return;
    }
    // Off-screen nodes are not rendered: bring the node in, then focus it.
    void flow.setCenter(box.x + box.width / 2, box.y + box.height / 2, {
      duration: 0,
      zoom: flow.getZoom(),
    });
    setTimeout(() => {
      focusElement(rootRef.current, nextId);
    }, RENDER_DELAY_MS);
  };

  const activate = (node: GraphFlowNode, key: string): boolean => {
    if (key === "Enter" && node.type === "person") {
      markMorph("person", node.data.person.personId, treeSlot(node.id));
      navigate({ id: node.data.person.personId, view: "person" });
      return true;
    }
    if (key === "Enter" || key === " ") {
      selectInGraph(selectionOf(node));
      return true;
    }
    if (key.toLowerCase() === "f" && node.type === "person") {
      onFocusPerson(node.data.person.personId);
      return true;
    }
    return false;
  };

  return (event) => {
    const nodeId = focusedNodeId(event);
    const node = nodeId ? nodes.get(nodeId) : undefined;
    if (!node || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const direction = ARROWS[event.key];
    if (direction) {
      moveFocus(node.id, direction);
    } else if (!activate(node, event.key)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
};
