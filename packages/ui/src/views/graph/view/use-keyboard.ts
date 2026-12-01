import { useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";

import { markMorph, treeSlot } from "../../../components/morph";
import { navigate } from "../../../state/router";
import { neighbourInDirection } from "../layout/navigate";
import type { Direction } from "../layout/navigate";
import type { GraphLayout } from "../layout/types";
import type { NodeActions } from "./node-shell";
import type { GraphNode } from "./scene";

const ARROWS: Record<string, Direction> = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
};

/**
 * Arrow keys move between nodes by geometry, Enter opens the person, Space
 * selects (the button's own press), F re-centres the tree on the person.
 * Focusing a node brings it into view: the canvas pans to it.
 */
export const useGraphKeyboard = (
  layout: GraphLayout,
  onFocusPerson: (personId: string) => void
): Pick<NodeActions, "keyDown" | "register"> => {
  const elements = useRef(new Map<string, HTMLButtonElement>());

  return useMemo(() => {
    const handle = (key: string, node: GraphNode): boolean => {
      const direction = ARROWS[key];
      if (direction) {
        const nextId = neighbourInDirection(layout.nodes, node.id, direction);
        elements.current.get(nextId ?? "")?.focus();
        return true;
      }
      if (node.kind !== "person") {
        return false;
      }
      if (key === "Enter") {
        markMorph("person", node.person.personId, treeSlot(node.id));
        navigate({ id: node.person.personId, view: "person" });
        return true;
      }
      if (key.toLowerCase() === "f") {
        onFocusPerson(node.person.personId);
        return true;
      }
      return false;
    };
    return {
      keyDown: (event: KeyboardEvent<HTMLButtonElement>, node) => {
        const modified = event.altKey || event.ctrlKey || event.metaKey;
        if (!modified && handle(event.key, node)) {
          event.preventDefault();
        }
      },
      register: (nodeId, element) => {
        if (element) {
          elements.current.set(nodeId, element);
        } else {
          elements.current.delete(nodeId);
        }
      },
    };
  }, [layout, onFocusPerson]);
};
