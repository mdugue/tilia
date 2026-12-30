import { toast } from "@ui-sdk/react/toast";
import { mergeRecords } from "@urahn/core";
import type {
  MergeKind,
  MergeWords,
  RecordMerge,
  TreeSnapshot,
} from "@urahn/core";

import { i18n } from "../../../i18n";
import { run, storesNow } from "../../../lib/run";
import { announceUndoable } from "../../../lib/undo-keys";
import { isDrafting, keepApart, mutate } from "../../../state/app";
import { currentRoute, navigate } from "../../../state/router";
import type { Route } from "../../../state/router";

const VIEWS = { place: "places", source: "sources" } as const;

/** The page of a record; an archive and a citation have none of their own. */
export const pageOfRecord = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  id: string
): Route | null => {
  if (kind === "citation") {
    const sourceId = snapshot.citations.get(id)?.sourceId;
    return sourceId ? { id: sourceId, view: "sources" } : null;
  }
  return kind === "repository" ? null : { id, view: VIEWS[kind] };
};

/** The page of a record that became part of another leads to that one. */
const followMerge = (merges: readonly RecordMerge[]): void => {
  const route = currentRoute();
  if (!("id" in route && route.id)) {
    return;
  }
  const { id } = route;
  const merge = merges.find(({ otherIds }) => otherIds.includes(id));
  if (merge && (merge.kind === "place" || merge.kind === "source")) {
    navigate(
      { id: merge.keepId, view: VIEWS[merge.kind] },
      { force: true, replace: true }
    );
  }
};

/**
 * A merge on its way: the page shows the records until the tree is read
 * again, and a second press would add their names and notes once more.
 */
let isMerging = false;

/** Makes one record of each of the merges, in one step; true once done. */
export const storeMerges = async (
  snapshot: TreeSnapshot,
  merges: readonly RecordMerge[],
  words: MergeWords,
  success: string
): Promise<boolean> => {
  if (isMerging) {
    return false;
  }
  isMerging = true;
  const done = await run(async () => {
    await mutate((tx) => {
      mergeRecords(tx, snapshot, merges, words);
    });
    return true;
  });
  isMerging = false;
  if (!done) {
    return false;
  }
  followMerge(merges);
  // On an edit page the merge is a part of what "Fertig" stores.
  if (!isDrafting()) {
    announceUndoable(success);
  }
  return true;
};

/** Keeps the records apart from now on, and offers the way back. */
export const callDifferent = async (ids: readonly string[]): Promise<void> => {
  const set = async (apart: boolean) =>
    await run(async () => {
      await keepApart(ids, apart);
      return true;
    });
  if (storesNow() && (await set(true))) {
    toast.success(i18n.t("duplicates:apart.tag"), {
      action: {
        label: i18n.t("common:actions.undo"),
        onAction: async () => {
          await set(false);
        },
      },
    });
  }
};
