import { detectVideoCodec, importMedia, targetKey } from "@tilia/core";
import type { MediaImport, MediaItem, TreeSnapshot } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import { StarIcon, Undo2Icon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { FormSection } from "../../../components/form-section";
import {
  MediaAdd,
  MediaRail,
  MediaTile,
} from "../../../components/panels/media-gallery";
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
import { mediaTitleOf } from "../../media/thumb";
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
  readOnly: boolean;
}

/**
 * One file as its tile. While editing, the portrait mark and the way to
 * take the file off lie over the tile and the caption is a field under it.
 */
const MediaRow = ({ row, draft, patch, readOnly }: MediaRowProps) => {
  const { t } = useTranslation("persons");
  const { item, linkId } = row;
  if (readOnly) {
    return (
      <MediaTile
        below={
          row.caption ? (
            <span className="text-muted-foreground block text-xs">
              {row.caption}
            </span>
          ) : null
        }
        item={item}
      />
    );
  }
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
    <MediaTile
      below={
        row.removed ? (
          <span className="text-muted-foreground flex min-h-[var(--tilia-control-height)] items-center text-xs">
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
        )
      }
      controls={
        <>
          {kindOfItem(item) === "image" && !row.removed ? (
            <Button
              aria-label={t(
                isPortrait
                  ? "panels.media.unsetPortrait"
                  : "panels.media.setPortrait"
              )}
              aria-pressed={isPortrait}
              data-variant="ghost"
              onClick={() => {
                patch({ portraitId: isPortrait ? null : item.id });
              }}
              title={t(
                isPortrait
                  ? "panels.media.isPortrait"
                  : "panels.media.setPortrait"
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
              { title }
            )}
            data-variant="ghost"
            onClick={toggleRemoved}
          >
            {row.removed ? (
              <Undo2Icon aria-hidden="true" />
            ) : (
              <XIcon aria-hidden="true" />
            )}
          </Button>
        </>
      }
      gone={row.removed}
      item={item}
    />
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
  /** The page is read: the tiles alone, and nothing when there are none. */
  readOnly?: boolean;
}

/**
 * Pictures and documents of the person, as the same tiles for reading and
 * for editing. Files go into the project when they are picked or dropped;
 * linking them, captions, removals and the portrait are part of the draft
 * and written on Save.
 */
export const MediaSection = ({
  personId,
  draft,
  patch,
  readOnly = false,
}: MediaSectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const platform = usePlatform();
  const importFiles = useImportFiles();
  const [busy, setBusy] = useState(false);
  const rows = useMemo(
    () => rowsOf(snapshot, personId, draft),
    [snapshot, personId, draft]
  );
  if (readOnly && rows.length === 0) {
    return null;
  }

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
  const drop = async (files: File[]) => {
    const dropped = await readDroppedFiles(files);
    notifyUnsupported(dropped.unsupported);
    await add(dropped.files);
  };
  const shown = rows.filter((row) => !row.removed).length;

  return (
    <FormSection
      count={shown || undefined}
      hint={personId ? undefined : t("edit.media.hint")}
      title={t("edit.media.title")}
    >
      <MediaRail>
        {rows.map((row) => (
          <MediaRow
            draft={draft}
            key={row.key}
            patch={patch}
            readOnly={readOnly}
            row={row}
          />
        ))}
        {readOnly ? null : (
          <MediaAdd
            alone={rows.length === 0}
            busy={busy}
            id={MEDIA_SECTION_ID}
            onDropFiles={(files) => {
              void drop(files);
            }}
            onPick={() => {
              void pick();
            }}
          />
        )}
      </MediaRail>
    </FormSection>
  );
};
