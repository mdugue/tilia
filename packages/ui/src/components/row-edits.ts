import type { TreeSnapshot, Tx } from "@tilia/core";
import { useCallback, useState } from "react";

import { useDraftDiff, useSnapshot } from "../state/app";
import { countChanges } from "./edit-page";

/** One kind of row that is edited in place, e.g. the citations of a source. */
export interface RowKind<Fields extends object> {
  /** The fields of a row as the tree holds them; `null` once it is gone. */
  storedOf: (snapshot: TreeSnapshot, id: string) => Fields | null;
  /** Writes a row whose fields differ from what the tree holds. */
  write: (tx: Tx, snapshot: TreeSnapshot, id: string, fields: Fields) => void;
}

/**
 * The fields of rows that are edited in place on a record page. Like the
 * page's own fields they are a draft: what is typed stays here until the
 * page saves, and is gone when it cancels. `changes` and `write` make it a
 * part of the page's `FieldDraft`.
 */
export interface RowEdits<Fields extends object> {
  /** The fields of a row as the page shows them: as typed, else as stored. */
  of: (id: string, stored: Fields) => Fields;
  patch: (id: string, stored: Fields, changes: Partial<Fields>) => void;
  /**
   * How many stored rows have other fields now. A row the open draft added
   * is one change already, whatever is typed in it.
   */
  changes: number;
  write: (tx: Tx) => void;
}

export const useRowEdits = <Fields extends object>(
  kind: RowKind<Fields>,
  editing: boolean
): RowEdits<Fields> => {
  const snapshot = useSnapshot();
  const diff = useDraftDiff();
  const [session, setSession] = useState({
    edits: new Map<string, Fields>(),
    editing,
  });
  if (session.editing !== editing) {
    // Entering or leaving the edit state starts from the stored rows.
    setSession({ edits: new Map(), editing });
  }
  const patch = useCallback(
    (id: string, stored: Fields, changes: Partial<Fields>) => {
      setSession((current) => {
        const fields = { ...(current.edits.get(id) ?? stored), ...changes };
        return { ...current, edits: new Map([...current.edits, [id, fields]]) };
      });
    },
    []
  );
  const { edits } = session;
  const changed = [...edits].filter(([id, fields]) => {
    const stored = kind.storedOf(snapshot, id);
    return stored !== null && countChanges(fields, stored) > 0;
  });
  return {
    changes: changed.filter(([id]) => !diff.added.has(id)).length,
    of: (id, stored) => edits.get(id) ?? stored,
    patch,
    write: (tx) => {
      for (const [id, fields] of changed) {
        kind.write(tx, snapshot, id, fields);
      }
    },
  };
};
