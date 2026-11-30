import { targetKey } from "@tilia/core";
import type { MediaItem } from "@tilia/core";
import { FileTextIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";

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

/**
 * The person's pictures and documents as a strip of large thumbnails, the
 * portrait first. Each one opens in the media view.
 */
export const MediaGallery = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const items = useMemo(() => {
    const portraitId = snapshot.persons.get(personId)?.primaryMediaId;
    const links =
      snapshot.mediaLinksByTarget.get(targetKey("person", personId)) ?? [];
    const found = links.flatMap((link) => {
      const item = snapshot.media.get(link.mediaId);
      return item ? [item] : [];
    });
    return [
      ...found.filter((item) => item.id === portraitId),
      ...found.filter((item) => item.id !== portraitId),
    ];
  }, [snapshot, personId]);
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{t("detail.empty.media")}</p>
    );
  }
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
