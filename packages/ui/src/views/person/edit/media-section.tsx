import { detectVideoCodec, importMedia, targetKey } from "@tilia/core";
import type { MediaImport, MediaItem, TreeSnapshot } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import { ImagePlusIcon, StarIcon, Undo2Icon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { DragEvent } from "react";

import { FormSection } from "../../../components/form-section";
import { useTranslation } from "../../../i18n";
import { run } from "../../../lib/run";
import {
  refresh,
  useApp,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../../state/app";
import { readDroppedFiles } from "../../media/import";
import { kindOfItem } from "../../media/logic";
import { notifyUnsupported, pickMediaFiles } from "../../media/pick";
import { createPlaybackCopiesInBackground } from "../../media/playback-copy";
import { MediaThumb, mediaTitleOf } from "../../media/thumb";
import type { PersonDraft } from "./draft";
import type { SectionProps } from "./identity-section";

/** The element the portrait button in the page head scrolls to. */
export const MEDIA_SECTION_ID = "person-edit-media";

interface Row {
  key: string;
  item: MediaItem;
  /** The stored link; `null` for a file added in this session. */
  linkId: string | null;
  caption: string;
  removed: boolean;
}

/** Stored links with the draft laid over them, then the added files. */
const rowsOf = (
  snapshot: TreeSnapshot,
  personId: string | null,
  draft: PersonDraft
): Row[] => {
  const rows: Row[] = [];
  const links = personId
    ? (snapshot.mediaLinksByTarget.get(targetKey("person", personId)) ?? [])
    : [];
  for (const link of links) {
    const item = snapshot.media.get(link.mediaId);
    if (item) {
      rows.push({
        caption: draft.mediaCaptions[link.id] ?? link.caption ?? "",
        item,
        key: link.id,
        linkId: link.id,
        removed: draft.removedMediaLinks.includes(link.id),
      });
    }
  }
  for (const entry of draft.addedMedia) {
    const item = snapshot.media.get(entry.mediaId);
    if (item) {
      rows.push({
        caption: entry.caption,
        item,
        key: entry.key,
        linkId: null,
        removed: false,
      });
    }
  }
  return rows;
};

interface MediaRowProps extends SectionProps {
  row: Row;
}

const MediaRow = ({ row, draft, patch }: MediaRowProps) => {
  const { t } = useTranslation("persons");
  const { item, linkId } = row;
  const title = mediaTitleOf(item);
  const isPortrait = draft.portraitId === item.id && !row.removed;
  const setCaption = (caption: string) => {
    if (linkId) {
      patch({ mediaCaptions: { ...draft.mediaCaptions, [linkId]: caption } });
    } else {
      patch({
        addedMedia: draft.addedMedia.map((entry) =>
          entry.key === row.key ? { ...entry, caption } : entry
        ),
      });
    }
  };
  const toggleRemoved = () => {
    if (!linkId) {
      patch({
        addedMedia: draft.addedMedia.filter((entry) => entry.key !== row.key),
        portraitId: isPortrait ? null : draft.portraitId,
      });
    } else if (row.removed) {
      patch({
        removedMediaLinks: draft.removedMediaLinks.filter(
          (id) => id !== linkId
        ),
      });
    } else {
      patch({ removedMediaLinks: [...draft.removedMediaLinks, linkId] });
    }
  };
  return (
    <li className="flex items-center gap-3">
      <span
        className={`bg-muted relative size-16 shrink-0 overflow-hidden rounded-xl ${row.removed ? "opacity-40" : ""}`}
      >
        <MediaThumb iconClassName="size-6" item={item} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span
          className={`truncate text-sm font-medium ${row.removed ? "line-through opacity-50" : ""}`}
        >
          {title}
        </span>
        {row.removed ? (
          <span className="text-muted-foreground text-xs">
            {t("edit.media.staged")}
          </span>
        ) : (
          <Input
            aria-label={t("edit.media.caption", { title })}
            autoComplete="off"
            className="w-full"
            onValueChange={(next: string) => {
              setCaption(next);
            }}
            placeholder={t("edit.media.captionPlaceholder")}
            value={row.caption}
          />
        )}
      </div>
      {kindOfItem(item) === "image" && !row.removed ? (
        <Button
          aria-label={t(
            isPortrait
              ? "panels.media.unsetPortrait"
              : "panels.media.setPortrait"
          )}
          aria-pressed={isPortrait}
          className="max-md:size-11"
          data-variant="ghost"
          onClick={() => {
            patch({ portraitId: isPortrait ? null : item.id });
          }}
          title={t(
            isPortrait ? "panels.media.isPortrait" : "panels.media.setPortrait"
          )}
        >
          <StarIcon
            aria-hidden="true"
            className={isPortrait ? "text-accent fill-current" : ""}
          />
        </Button>
      ) : null}
      <Button
        aria-label={t(
          row.removed ? "edit.media.restore" : "edit.media.remove",
          {
            title,
          }
        )}
        className="max-md:size-11"
        data-variant="ghost"
        onClick={toggleRemoved}
      >
        {row.removed ? (
          <Undo2Icon aria-hidden="true" />
        ) : (
          <XIcon aria-hidden="true" />
        )}
      </Button>
    </li>
  );
};

/** Imports files into the project and returns their media ids, in order. */
const useImportFiles = (): ((
  files: readonly MediaImport[]
) => Promise<string[]>) => {
  const platform = usePlatform();
  const project = useOpenProject();
  const store = useTreeStore();
  return async (files) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    const ids: string[] = [];
    const hevcIds: string[] = [];
    for (const file of files) {
      const { deduplicated, mediaId } = await importMedia(services, file);
      ids.push(mediaId);
      if (!deduplicated && detectVideoCodec(file.bytes) === "hevc") {
        hevcIds.push(mediaId);
      }
    }
    await refresh();
    if (platform.kind === "desktop") {
      void createPlaybackCopiesInBackground(services, hevcIds);
    }
    return ids;
  };
};

interface MediaSectionProps extends SectionProps {
  /** `null` while the person is being created. */
  personId: string | null;
}

/**
 * Pictures and documents of the person. Files go into the project when
 * they are picked or dropped; linking them, captions, removals and the
 * portrait are part of the draft and written on Save.
 */
export const MediaSection = ({ personId, draft, patch }: MediaSectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const platform = usePlatform();
  const importFiles = useImportFiles();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const rows = useMemo(
    () => rowsOf(snapshot, personId, draft),
    [snapshot, personId, draft]
  );

  const add = async (files: readonly MediaImport[]) => {
    if (files.length === 0) {
      return;
    }
    setBusy(true);
    const ids = await run(async () => await importFiles(files));
    setBusy(false);
    const known = new Set(
      rows.filter((row) => !row.removed).map((row) => row.item.id)
    );
    const fresh = [...new Set(ids)].filter((id) => !known.has(id));
    if (fresh.length === 0) {
      return;
    }
    const current = useApp.getState().snapshot?.media;
    const firstImage = fresh.find((id) => {
      const item = current?.get(id);
      return item ? kindOfItem(item) === "image" : false;
    });
    patch({
      addedMedia: [
        ...draft.addedMedia,
        ...fresh.map((mediaId) => ({ caption: "", key: mediaId, mediaId })),
      ],
      portraitId: draft.portraitId ?? firstImage ?? null,
    });
  };
  const pick = async () => {
    const files = await run(async () => await pickMediaFiles(platform.files));
    await add(files ?? []);
  };
  const drop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setOver(false);
    const dropped = await readDroppedFiles([...event.dataTransfer.files]);
    notifyUnsupported(dropped.unsupported);
    await add(dropped.files);
  };

  return (
    <FormSection hint={t("edit.media.hint")} title={t("edit.media.title")}>
      {rows.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <MediaRow draft={draft} key={row.key} patch={patch} row={row} />
          ))}
        </ul>
      ) : null}
      <div
        className={`border-border flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-dashed px-3 py-3 transition-colors ${over ? "bg-accent-soft border-accent" : ""}`}
        data-dropzone="media"
        id={MEDIA_SECTION_ID}
        onDragLeave={() => {
          setOver(false);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOver(true);
        }}
        onDrop={(event) => {
          void drop(event);
        }}
      >
        <Button
          disabled={busy}
          onClick={() => {
            void pick();
          }}
        >
          <ImagePlusIcon aria-hidden="true" />
          {t(busy ? "panels.media.importing" : "panels.media.add")}
        </Button>
        <span className="text-muted-foreground text-xs">
          {t("edit.media.drop")}
        </span>
      </div>
    </FormSection>
  );
};
