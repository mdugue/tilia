import type { GraphFlowNode } from "../layout/flow";
import { personNodeId, unionNodeId } from "../model/types";
import type { GraphSelection } from "./state";

export const selectionOf = (node: GraphFlowNode): GraphSelection =>
  node.type === "person"
    ? { kind: "person", personId: node.data.person.personId }
    : { familyId: node.data.union.familyId, kind: "union" };

export const nodeIdOf = (selection: GraphSelection | null): string | null => {
  if (!selection) {
    return null;
  }
  return selection.kind === "person"
    ? personNodeId(selection.personId)
    : unionNodeId(selection.familyId);
};
