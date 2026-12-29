import { fileNameOfPath, targetKey } from "@urahn/core";
import type { MediaItem, TreeSnapshot } from "@urahn/core";
import { FileTextIcon, ImagePlusIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { FileDrop } from "../file-drop";
import { Morph, MorphLink } from "../morph";
import type { Target } from "./target";

/** What a file is called: its title, else its name without the folders. */
export const useMediaTitle = (): ((item: MediaItem) => string) => {
  const { t } = useTranslation("persons");
  return (item) =>
    item.title ||
    fileNameOfPath(item.originalName ?? "") ||
    t("panels.media.untitled");
};

interface MediaTileProps {
  item: MediaItem;
  /** Buttons laid over the tile's upper corners, while its page is edited. */
  controls?: ReactNode;
  /** A line under the tile, as wide as the tile: its caption. */
  below?: ReactNode;
  /** The link is about to go: the tile steps back. */
  gone?: boolean;
  /** Where the tile stands; say it when a page can show a file twice. */
  place?: string;
}

/** One picture or document as a large thumbnail that opens it. */
export const MediaTile = ({
  item,
  controls,
  below,
  gone = false,
  place = "rail",
}: MediaTileProps) => {
  const { t } = useTranslation("persons");
  const title = useMediaTitle()(item);
  return (
    <li className="flex shrink-0 flex-col gap-1.5">
      <div className="relative">
        <MorphLink
          aria-label={t("panels.media.open", { title })}
          className={`bg-muted group relative flex h-28 min-w-28 items-center justify-center overflow-hidden rounded-2xl transition-[scale] active:scale-[0.98] md:h-36 ${gone ? "opacity-40" : ""}`}
          id={item.id}
          section="media"
          slot={place}
          title={title}
        >
          {item.thumbnailDataUrl ? (
            <Morph
              at={{ id: item.id, section: "media", slot: place }}
              part="figure"
            >
              <img
                alt=""
                className="h-full w-auto max-w-56 min-w-full object-cover transition-opacity group-hover:opacity-90"
                draggable={false}
                src={item.thumbnailDataUrl}
              />
            </Morph>
          ) : (
            <span className="text-muted-foreground flex w-28 flex-col items-center gap-1.5 px-2">
              <FileTextIcon aria-hidden="true" className="size-6" />
              <span className="line-clamp-2 text-center text-[0.6875rem] break-all">
                {title}
              </span>
            </span>
          )}
        </MorphLink>
        {controls ? <div className="media-controls">{controls}</div> : null}
      </div>
      {below ? <div className="w-0 min-w-full">{below}</div> : null}
    </li>
  );
};

/** The row media tiles stand in; it scrolls sideways when they are many. */
export const MediaRail = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation("persons");
  return (
    <ul
      aria-label={t("panels.tab.media")}
      className="-mx-1 flex shrink-0 [scrollbar-width:thin] gap-2 overflow-x-auto px-1 py-1"
    >
      {children}
    </ul>
  );
};

/** A strip of large thumbnails; each one opens in the media view. */
export const MediaTiles = ({ items }: { items: readonly MediaItem[] }) => (
  <MediaRail>
    {items.map((item) => (
      <MediaTile item={item} key={item.id} />
    ))}
  </MediaRail>
);

interface MediaAddProps {
  busy: boolean;
  onPick: () => void;
  /** Files dropped on it; without this nothing can be dropped here. */
  onDropFiles?: (files: File[]) => void;
  /** No tile stands before it: it is a line then, not a tile. */
  alone: boolean;
}

/**
 * Where files are added to a strip of tiles: an empty tile at its end.
 * Without any tile it is one line, so an empty block stays low.
 */
export const MediaAdd = ({
  busy,
  onPick,
  onDropFiles,
  alone,
}: MediaAddProps) => {
  const { t } = useTranslation("persons");
  const content = (
    <>
      <button disabled={busy} onClick={onPick} type="button">
        <ImagePlusIcon aria-hidden="true" className="size-4 shrink-0" />
        {t(busy ? "panels.media.importing" : "panels.media.add")}
      </button>
      {alone && onDropFiles ? <span>{t("edit.media.drop")}</span> : null}
    </>
  );
  const alonePart = alone ? "" : undefined;
  // The zone is the tile itself, inside the item: a list holds only items.
  return (
    <li className={alone ? "flex flex-1" : "shrink-0"}>
      {onDropFiles ? (
        <FileDrop
          className="media-add flex-1"
          multiple
          onFiles={onDropFiles}
          render={<div data-alone={alonePart} />}
        >
          {content}
        </FileDrop>
      ) : (
        <div className="media-add flex-1" data-alone={alonePart}>
          {content}
        </div>
      )}
    </li>
  );
};

/**
 * The media items linked to one record, in the order they were linked, each
 * once: a merge can leave two links to one file (two captions, two regions).
 */
export const linkedMedia = (
  snapshot: TreeSnapshot,
  target: Target
): MediaItem[] => {
  const links =
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? [];
  return [...new Set(links.map((link) => link.mediaId))].flatMap(
    (mediaId) => snapshot.media.get(mediaId) ?? []
  );
};

/** A person's pictures and documents, the portrait first. */
export const personMedia = (
  snapshot: TreeSnapshot,
  personId: string
): MediaItem[] => {
  const portraitId = snapshot.persons.get(personId)?.primaryMediaId;
  const found = linkedMedia(snapshot, { id: personId, kind: "person" });
  return [
    ...found.filter((item) => item.id === portraitId),
    ...found.filter((item) => item.id !== portraitId),
  ];
};
