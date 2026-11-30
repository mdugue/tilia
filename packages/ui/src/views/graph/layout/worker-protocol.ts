import type { ElkNode } from "elkjs/lib/elk-api";

export interface LayoutRequest {
  id: number;
  graph: ElkNode;
}

export type LayoutResponse =
  | { id: number; ok: true; graph: ElkNode; elapsedMs: number }
  | { id: number; ok: false; message: string };
