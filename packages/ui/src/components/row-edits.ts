import type { TreeSnapshot, Tx } from "@urahn/core";
import { useCallback, useState } from "react";

import { useDraftDiff, useSnapshot } from "../state/app";
import { sameState, useSteppedChange } from "../state/draft-steps";
import { countChanges, sameValue } from "./edit-page";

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

/** What was typed into a row, and the row as it was then. */
interface Edit<Fields extends object> {
  base: Fields;
  fields: Fields;
}

/**
 * A row as the page shows it: what was typed, on top of the row as it is
 * now. A field that reads as it did when typing began follows the row, so
 * what a dialog or another action wrote to it since is neither hidden nor
 * written back on Save.
 */
const shownOf = <Fields extends object>(
  edit: Edit<Fields>,
  stored: Fields
): Fields => {
  const base = new Map(Object.entries(edit.base));
  const now = new Map(Object.entries(stored));
  const typed = Object.entries(edit.fields).filter(
    ([key, value]) =>
      !sameValue(value, base.get(key)) || sameValue(now.get(key), base.get(key))
  );
  return { ...stored, ...Object.fromEntries(typed) };
};

export const useRowEdits = <Fields extends object>(
  kind: RowKind<Fields>,
  editing: boolean
): RowEdits<Fields> => {
  const snapshot = useSnapshot();
  const diff = useDraftDiff();
  const [session, setSession] = useState({
    edits: new Map<string, Edit<Fields>>(),
    editing,
  });
  if (session.editing !== editing) {
    // Entering or leaving the edit state starts from the stored rows.
    setSession({ edits: new Map(), editing });
  }
  const change = useSteppedChange(session, setSession);
  const patch = useCallback(
    (id: string, stored: Fields, changes: Partial<Fields>) => {
      change(`${id}:${Object.keys(changes).join(",")}`, (current) => {
        const before = current.edits.get(id);
        const shown = before ? shownOf(before, stored) : stored;
        const fields = { ...shown, ...changes };
        const edits = new Map(current.edits);
        // A row typed back to what is stored is no edit, and its step goes.
        if (sameState(fields, stored)) {
          edits.delete(id);
        } else {
          edits.set(id, { base: stored, fields });
        }
        return { ...current, edits };
      });
    },
    [change]
  );
  const { edits } = session;
  const changed = [...edits].flatMap(([id, edit]) => {
    const stored = kind.storedOf(snapshot, id);
    const fields = stored ? shownOf(edit, stored) : null;
    return fields && stored && countChanges(fields, stored) > 0
      ? [{ fields, id }]
      : [];
  });
  return {
    changes: changed.filter(({ id }) => !diff.added.has(id)).length,
    of: (id, stored) => {
      const edit = edits.get(id);
      return edit ? shownOf(edit, stored) : stored;
    },
    patch,
    write: (tx) => {
      for (const { fields, id } of changed) {
        kind.write(tx, snapshot, id, fields);
      }
    },
  };
};
