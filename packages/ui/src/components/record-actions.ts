import {
  deleteFamily,
  deleteMedia,
  deletePlace,
  deleteSource,
  pruneOrphanMedia,
} from "@tilia/core";
import { toast } from "@ui-sdk/react/toast";
import { FolderOpenIcon, Trash2Icon } from "lucide-react";

import { i18n } from "../i18n";
import { confirm } from "../lib/confirm";
import { run } from "../lib/run";
import { mutate, useApp } from "../state/app";
import { currentRoute, navigate } from "../state/router";
import type { Route } from "../state/router";
import type { MenuAction } from "./context-menu";

/*
 * Deleting a family, place, source or media item, as plain functions: the
 * record's page and its context menu ask the same question and do the same
 * thing. Each resolves to true once the record is gone.
 */

const DELETE_LABELS = {
  cancelLabel: () => i18n.t("common:actions.cancel"),
  confirmLabel: () => i18n.t("common:actions.delete"),
};

type CountedKey =
  | "media:delete.description"
  | "places:delete.children"
  | "places:delete.events"
  | "sources:delete.description";

/** What happens to things that hang on the record; nothing to say for none. */
const counted = (key: CountedKey, count = 0): string | undefined =>
  count > 0 ? i18n.t(key, { count }) : undefined;

const sentences = (...parts: (string | undefined)[]): string | undefined =>
  parts.filter(Boolean).join(" ") || undefined;

const removed = async (change: Parameters<typeof mutate>[0]) =>
  (await run(
    async () => {
      await mutate(change);
      return true;
    },
    { success: i18n.t("common:feedback.deleted") }
  )) === true;

export const askDeleteFamily = async (familyId: string): Promise<boolean> => {
  const agreed = await confirm({
    cancelLabel: DELETE_LABELS.cancelLabel(),
    confirmLabel: DELETE_LABELS.confirmLabel(),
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

export const askDeletePlace = async (placeId: string): Promise<boolean> => {
  const { snapshot } = useApp.getState();
  const place = snapshot?.places.get(placeId);
  if (!snapshot || !place) {
    return false;
  }
  const agreed = await confirm({
    cancelLabel: DELETE_LABELS.cancelLabel(),
    confirmLabel: DELETE_LABELS.confirmLabel(),
    description: sentences(
      counted(
        "places:delete.children",
        snapshot.placeChildren.get(placeId)?.length
      ),
      counted(
        "places:delete.events",
        snapshot.eventsByPlace.get(placeId)?.length
      )
    ),
    destructive: true,
    title: i18n.t("places:delete.title", { name: place.name }),
  });
  return (
    agreed &&
    (await removed((tx) => {
      deletePlace(tx, placeId, place.parentId);
    }))
  );
};

export const askDeleteSource = async (sourceId: string): Promise<boolean> => {
  const { snapshot } = useApp.getState();
  const source = snapshot?.sources.get(sourceId);
  if (!snapshot || !source) {
    return false;
  }
  const agreed = await confirm({
    cancelLabel: DELETE_LABELS.cancelLabel(),
    confirmLabel: DELETE_LABELS.confirmLabel(),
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

export const askDeleteMedia = async (mediaId: string): Promise<boolean> => {
  const { snapshot, project, store } = useApp.getState();
  const item = snapshot?.media.get(mediaId);
  if (!snapshot || !item || !project || !store) {
    return false;
  }
  const agreed = await confirm({
    cancelLabel: DELETE_LABELS.cancelLabel(),
    confirmLabel: DELETE_LABELS.confirmLabel(),
    description: counted(
      "media:delete.description",
      snapshot.mediaLinksByMedia.get(mediaId)?.length
    ),
    destructive: true,
    title: i18n.t("media:delete.title", {
      title: item.title || item.originalName || item.sha256,
    }),
  });
  if (!agreed) {
    return false;
  }
  const pruned = await run(async () => {
    await mutate((tx) => {
      deleteMedia(tx, mediaId);
    });
    // Files stay while a (soft-deleted) row still needs them for undo.
    return await pruneOrphanMedia({ files: project.media, store });
  });
  if (pruned === undefined) {
    return false;
  }
  toast.success(
    i18n.t("common:feedback.deleted"),
    pruned > 0
      ? { description: i18n.t("media:delete.pruned", { count: pruned }) }
      : undefined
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

/** Deletes from a menu; a page that showed the record returns to its list. */
const deleteFromMenu = async (kind: RecordKind, id: string): Promise<void> => {
  const gone = await ASK_DELETE[kind](id);
  if (gone && shows(currentRoute(), kind, id)) {
    navigate({ view: VIEW_OF[kind] }, { force: true, replace: true });
  }
};

/** The context menu of a family, place, source or media item. */
export const recordMenuActions = (
  kind: RecordKind,
  id: string
): MenuAction[] => [
  {
    icon: FolderOpenIcon,
    id: "open",
    label: i18n.t("common:actions.open"),
    run: () => {
      navigate({ id, view: VIEW_OF[kind] });
    },
  },
  {
    destructive: true,
    icon: Trash2Icon,
    id: "delete",
    label: i18n.t("common:actions.deleteAsk"),
    run: () => {
      void deleteFromMenu(kind, id);
    },
  },
];
