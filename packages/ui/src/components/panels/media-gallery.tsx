import { targetKey } from "@tilia/core";
import type { MediaItem, TreeSnapshot } from "@tilia/core";
import { FileTextIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import type { Target } from "./target-label";

interface TileProps {
  item: MediaItem;
}

const Tile = ({ item }: TileProps) => {
  const { t } = useTranslation("persons");
  const title = item.title ?? item.originalName ?? t("panels.media.untitled");
  return (
    <li className="shrink-0">
      <a
        aria-label={t("panels.media.open", { title })}
        className="bg-muted group relative flex h-28 min-w-20 items-center justify-center overflow-hidden rounded-2xl md:h-36"
        href={`#/media/${encodeURIComponent(item.id)}`}
        title={title}
      >
        {item.thumbnailDataUrl ? (
          <img
            alt=""
            className="h-full w-auto max-w-56 object-cover transition-opacity group-hover:opacity-90"
            draggable={false}
            src={item.thumbnailDataUrl}
          />
        ) : (
          <span className="text-muted-foreground flex w-28 flex-col items-center gap-1.5 px-2">
            <FileTextIcon aria-hidden="true" className="size-6" />
            <span className="line-clamp-2 text-center text-[0.6875rem] break-all">
              {title}
            </span>
          </span>
        )}
      </a>
    </li>
  );
};

/** A strip of large thumbnails; each one opens in the media view. */
export const MediaTiles = ({ items }: { items: readonly MediaItem[] }) => {
  const { t } = useTranslation("persons");
  return (
    <ul
      aria-label={t("panels.tab.media")}
      className="-mx-1 flex shrink-0 [scrollbar-width:thin] gap-2 overflow-x-auto px-1 py-1"
    >
      {items.map((item) => (
        <Tile item={item} key={item.id} />
      ))}
    </ul>
  );
};

/** The media items linked to one record, in the order they were linked. */
export const linkedMedia = (
  snapshot: TreeSnapshot,
  target: Target
): MediaItem[] =>
  (
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? []
  ).flatMap((link) => {
    const item = snapshot.media.get(link.mediaId);
    return item ? [item] : [];
  });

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
