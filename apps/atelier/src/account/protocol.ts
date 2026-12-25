import type { SqlStatement } from "@urahn/core";

import type { TreeCopy } from "./tree-copy";

/** What the browser asks `/api/trees` for. */
export type TreesRequest =
  | { op: "list" }
  /** Makes a tree that nobody sees until it is finished. */
  | { op: "create"; name: string }
  | { op: "fill"; id: string; statements: SqlStatement[] }
  | { op: "finish"; id: string }
  | { op: "read"; id: string }
  | { op: "revision"; id: string }
  /** Lays down one part of a change that is too large for one request. */
  | {
      op: "stage";
      id: string;
      key: string;
      part: number;
      statements: SqlStatement[];
    }
  /**
   * Stores a change, all or nothing: the parts laid down under `staged`,
   * then `statements`. Refused with 409 when the tree is no longer at
   * `revision`.
   */
  | {
      op: "write";
      id: string;
      revision: number;
      staged?: string;
      statements: SqlStatement[];
    }
  | { op: "rename"; id: string; name: string }
  | { op: "remove"; id: string };

export interface TreeEntry {
  id: string;
  name: string;
  updatedAt: number;
}

export interface TreeState {
  copy: TreeCopy;
  revision: number;
}

export const STATUS = {
  changedElsewhere: 409,
  notFound: 404,
  notSetUp: 503,
  signedOut: 401,
} as const;
