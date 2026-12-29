import {
  deleteFamily,
  deleteMedia,
  deletePlace,
  deleteSource,
  pruneOrphanMedia,
} from "@urahn/core";
import { FolderOpenIcon, MergeIcon, Trash2Icon } from "lucide-react";

import { i18n } from "../i18n";
import { confirm } from "../lib/confirm";
import { run, storesNow } from "../lib/run";
import { announceDeleted } from "../lib/undo-keys";
import { mutate, useApp } from "../state/app";
import { currentRoute, navigate, registerRoute } from "../state/router";
import type { Route } from "../state/router";
import { mediaTitleOf } from "../views/media/thumb";
import { openMergeWith } from "../views/sanity/duplicates/open";
import type { PageAction } from "./action-bar";
import type { MenuAction } from "./context-menu";

/*
 * Deleting a family, place, source or media item, as plain functions: the
 * record's page and its context menu ask the same question and do the same
 * thing. Each resolves to true once the record is gone.
 */

type CountedKey =
  | "media:delete.description"
  | "places:delete.children"
  | "places:delete.events"
  | "sources:delete.description";

/** What happens to things that hang on the record; nothing to say for none. */
const counted = (key: CountedKey, count = 0): string | undefined =>
  count > 0 ? i18n.t(key, { count }) : undefined;

/** Runs a delete and says so; `true` once the record is gone. */
export const removed = async (
  change: Parameters<typeof mutate>[0]
): Promise<boolean> => {
  const done =
    (await run(async () => {
      await mutate(change);
      return true;
    })) === true;
  if (done) {
    announceDeleted();
  }
  return done;
};

const askDeleteFamily = async (familyId: string): Promise<boolean> => {
  const agreed = await confirm({
    description: i18n.t("families:detail.delete.description"),
    destructive: true,
    title: i18n.t("families:detail.delete.title"),
  });
  return (
    agreed &&
    (await removed((tx) => {
      deleteFamily(tx, familyId);
    }))
  );
};

const askDeletePlace = async (placeId: string): Promise<boolean> => {
  const { snapshot } = useApp.getState();
  const place = snapshot?.places.get(placeId);
  if (!snapshot || !place) {
    return false;
  }
  const agreed = await confirm({
    description:
      [
        counted(
          "places:delete.children",
          snapshot.placeChildren.get(placeId)?.length
        ),
        counted(
          "places:delete.events",
          snapshot.eventsByPlace.get(placeId)?.length
        ),
      ]
        .filter(Boolean)
        .join(" ") || undefined,
    destructive: true,
    title: i18n.t("places:delete.title", { name: place.name }),
  });
  return (
    agreed &&
    (await removed((tx) => {
      deletePlace(tx, placeId);
    }))
  );
};

const askDeleteSource = async (sourceId: string): Promise<boolean> => {
  const { snapshot } = useApp.getState();
  const source = snapshot?.sources.get(sourceId);
  if (!snapshot || !source) {
    return false;
  }
  const agreed = await confirm({
    description: counted(
      "sources:delete.description",
      snapshot.citationsBySource.get(sourceId)?.length
    ),
    destructive: true,
    title: i18n.t("sources:delete.title", { title: source.title }),
  });
  return (
    agreed &&
    (await removed((tx) => {
      deleteSource(tx, sourceId);
    }))
  );
};

const askDeleteMedia = async (mediaId: string): Promise<boolean> => {
  const { snapshot, project, store } = useApp.getState();
  const item = snapshot?.media.get(mediaId);
  if (!snapshot || !item || !project || !store) {
    return false;
  }
  const agreed = await confirm({
    description: counted(
      "media:delete.description",
      snapshot.mediaLinksByMedia.get(mediaId)?.length
    ),
    destructive: true,
    title: i18n.t("media:delete.title", {
      title: mediaTitleOf(item),
    }),
  });
  if (!agreed) {
    return false;
  }
  const done = await run(async () => {
    await mutate((tx) => {
      deleteMedia(tx, mediaId);
    });
    return true;
  });
  if (!done) {
    return false;
  }
  // Files stay while a (soft-deleted) row still needs them for undo. The
  // record is gone, whether its file could be removed or not.
  const pruned =
    (await run(
      async () => await pruneOrphanMedia({ files: project.media, store })
    )) ?? 0;
  announceDeleted(
    pruned > 0 ? i18n.t("media:delete.pruned", { count: pruned }) : undefined
  );
  return true;
};

export type RecordKind = "family" | "place" | "source" | "media";

const VIEW_OF = {
  family: "families",
  media: "media",
  place: "places",
  source: "sources",
} as const;

const ASK_DELETE: Record<RecordKind, (id: string) => Promise<boolean>> = {
  family: askDeleteFamily,
  media: askDeleteMedia,
  place: askDeletePlace,
  source: askDeleteSource,
};

const shows = (route: Route, kind: RecordKind, id: string): boolean =>
  route.view === VIEW_OF[kind] && "id" in route && route.id === id;

/** Where a page goes when its record is gone: a place to the one around it. */
const afterDelete = (kind: RecordKind, id: string): Route => {
  const parentId =
    kind === "place"
      ? useApp.getState().snapshot?.places.get(id)?.parentId
      : null;
  return parentId
    ? { id: parentId, view: "places" }
    : registerRoute(VIEW_OF[kind]);
};

/**
 * Asks, deletes, and leaves the record's page if that is what is shown:
 * the one delete of a record, for its page and for its context menu.
 */
export const deleteRecord = async (
  kind: RecordKind,
  id: string
): Promise<void> => {
  if (!storesNow()) {
    return;
  }
  const next = afterDelete(kind, id);
  const gone = await ASK_DELETE[kind](id);
  if (gone && shows(currentRoute(), kind, id)) {
    navigate(next, { force: true, replace: true });
  }
};

/** The kinds that "Zusammenführen mit …" is offered for. */
type MergeableKind = "person" | "place" | "source" | "repository";

/** Asks which record is the same; the merge is stored at once. */
const mergeWith = (kind: MergeableKind, id: string): void => {
  if (storesNow()) {
    openMergeWith({ id, kind });
  }
};

/** "Zusammenführen mit …" for a context menu. */
export const mergeMenuAction = (
  kind: MergeableKind,
  id: string
): MenuAction => ({
  icon: MergeIcon,
  id: "merge",
  label: i18n.t("duplicates:with.action"),
  run: () => {
    mergeWith(kind, id);
  },
});

/** The same in the menu of a record's page. */
export const mergePageAction = (
  kind: MergeableKind,
  id: string
): PageAction => ({
  ...mergeMenuAction(kind, id),
  icon: MergeIcon,
  priority: "rare",
});

/** The context menu of a family, place, source or media item. */
export const recordMenuActions = (
  kind: RecordKind,
  id: string
): MenuAction[] => [
  {
    icon: FolderOpenIcon,
    id: "open",
    label: i18n.t("common:actions.view"),
    run: () => {
      navigate({ id, view: VIEW_OF[kind] });
    },
  },
  ...(kind === "place" || kind === "source" ? [mergeMenuAction(kind, id)] : []),
  {
    destructive: true,
    icon: Trash2Icon,
    id: "delete",
    label: i18n.t("common:actions.deleteAsk"),
    run: () => {
      void deleteRecord(kind, id);
    },
  },
];
