import { Input } from "@ui-sdk/react/input";
import { IMAGE_EXTENSIONS, targetKey } from "@urahn/core";
import type { MediaImport, MediaItem, TreeSnapshot } from "@urahn/core";
import { StarIcon, Undo2Icon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { flushSync } from "react-dom";

import { FormSection } from "../../../components/form-section";
import { IconButton } from "../../../components/icon-button";
import {
  MediaAdd,
  MediaRail,
  MediaTile,
} from "../../../components/panels/media-gallery";
import { useTranslation } from "../../../i18n";
import { run } from "../../../lib/run";
import {
  letGoOfFile,
  useApp,
  usePlatform,
  useSnapshot,
  whileFilesArrive,
} from "../../../state/app";
import { kindOfItem } from "../../media/logic";
import { pickMediaFiles, readDroppedMedia } from "../../media/pick";
import { useTakeIn } from "../../media/take-in";
import { mediaTitleOf } from "../../media/thumb";
import { withAddedMedia } from "./draft";
import type { PersonDraft } from "./draft";
import type { SectionProps } from "./identity-section";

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
  const stored = personId
    ? (snapshot.mediaLinksByTarget.get(targetKey("person", personId)) ?? [])
    : [];
  // The portrait leads, as in the exported file (ADR 012). The stored one:
  // a tile does not jump while another is chosen.
  const portraitId = personId
    ? snapshot.persons.get(personId)?.primaryMediaId
    : null;
  const links = [
    ...stored.filter((link) => link.mediaId === portraitId),
    ...stored.filter((link) => link.mediaId !== portraitId),
  ];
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

/**
 * What the page shows while it is read. A file linked twice, with two
 * regions, looks the same twice: it is shown once for each caption.
 */
const shownRowsOf = (rows: readonly Row[]): Row[] =>
  rows.filter((row, index) =>
    rows.every(
      (other, at) =>
        at === index ||
        other.item.id !== row.item.id ||
        (row.caption
          ? other.caption !== row.caption || at > index
          : !other.caption && at > index)
    )
  );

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
        place={`rail:${row.key}`}
      />
    );
  }
  const title = mediaTitleOf(item);
  const isPortrait = draft.portraitId === item.id && !row.removed;
  const setCaption = (caption: string) => {
    if (linkId) {
      patch((current) => ({
        mediaCaptions: { ...current.mediaCaptions, [linkId]: caption },
      }));
    } else {
      patch((current) => ({
        addedMedia: current.addedMedia.map((entry) =>
          entry.key === row.key ? { ...entry, caption } : entry
        ),
      }));
    }
  };
  const toggleRemoved = () => {
    if (!linkId) {
      patch((current) => ({
        addedMedia: current.addedMedia.filter((entry) => entry.key !== row.key),
        portraitId: current.portraitId === item.id ? null : current.portraitId,
      }));
      // Added on this page and taken off again: the file was never here.
      letGoOfFile(item.id);
    } else if (row.removed) {
      patch((current) => ({
        removedMediaLinks: current.removedMediaLinks.filter(
          (id) => id !== linkId
        ),
      }));
    } else {
      patch((current) => ({
        removedMediaLinks: [...current.removedMediaLinks, linkId],
      }));
    }
  };
  return (
    <MediaTile
      below={
        row.removed ? (
          <span className="text-muted-foreground flex min-h-[var(--urahn-control-height)] items-center text-xs">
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
            <IconButton
              label={t(
                isPortrait
                  ? "panels.media.unsetPortrait"
                  : "panels.media.setPortrait"
              )}
              aria-pressed={isPortrait}
              onClick={() => {
                patch({ portraitId: isPortrait ? null : item.id });
              }}
            >
              <StarIcon
                aria-hidden="true"
                className={isPortrait ? "text-accent fill-current" : ""}
              />
            </IconButton>
          ) : null}
          <IconButton
            label={t(row.removed ? "edit.media.restore" : "edit.media.remove", {
              title,
            })}
            onClick={toggleRemoved}
          >
            {row.removed ? (
              <Undo2Icon aria-hidden="true" />
            ) : (
              <XIcon aria-hidden="true" />
            )}
          </IconButton>
        </>
      }
      gone={row.removed}
      item={item}
      place={`rail:${row.key}`}
    />
  );
};

interface AddMedia {
  /** Takes the files in and adds them to the draft. */
  add: (files: readonly MediaImport[]) => Promise<void>;
  busy: boolean;
  /** Opens the file picker; Save waits for what is chosen. */
  pick: (options?: { portrait?: boolean }) => void;
}

/**
 * Adds files to the person's draft. With `portrait`, the picker offers
 * pictures only and the first one chosen becomes the portrait.
 */
export const useAddMedia = (
  personId: string | null,
  patch: SectionProps["patch"]
): AddMedia => {
  const platform = usePlatform();
  const takeIn = useTakeIn();
  const [busy, setBusy] = useState(false);

  const addAs = async (
    files: readonly MediaImport[],
    portrait: boolean
  ): Promise<void> => {
    if (files.length === 0) {
      return;
    }
    setBusy(true);
    const ids = (await run(async () => await takeIn(files))) ?? [];
    // At once, so a Save that waited for the files finds them in the draft.
    flushSync(() => {
      setBusy(false);
      // The draft as it is by now: what was changed meanwhile stays.
      patch((current) => {
        const shown = useApp.getState().snapshot;
        if (!shown) {
          return {};
        }
        const added = withAddedMedia(shown, personId, current, ids);
        const picture = portrait
          ? ids.find((id) => {
              const item = shown.media.get(id);
              return item !== undefined && kindOfItem(item) === "image";
            })
          : undefined;
        return picture ? { ...added, portraitId: picture } : added;
      });
    });
  };

  const pickAs = async (portrait: boolean): Promise<void> => {
    const files = await run(
      async () =>
        await pickMediaFiles(
          platform.files,
          portrait ? IMAGE_EXTENSIONS : undefined
        )
    );
    await addAs(files ?? [], portrait);
  };

  return {
    add: async (files) => {
      await addAs(files, false);
    },
    busy,
    pick: (options = {}) => {
      void whileFilesArrive(pickAs(options.portrait ?? false));
    },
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
  const { add, busy, pick } = useAddMedia(personId, patch);
  const rows = useMemo(() => {
    const all = rowsOf(snapshot, personId, draft);
    return readOnly ? shownRowsOf(all) : all;
  }, [snapshot, personId, draft, readOnly]);
  if (readOnly && rows.length === 0) {
    return null;
  }

  const drop = async (files: File[]) => {
    const dropped = await readDroppedMedia(files);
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
            // Save waits for the whole of it, reading the files included.
            onDropFiles={(files) => {
              void whileFilesArrive(drop(files));
            }}
            onPick={() => {
              pick();
            }}
          />
        )}
      </MediaRail>
    </FormSection>
  );
};
