import { fileNameOfPath, hasMediaFile } from "@urahn/core";
import type { MediaItem, MediaKind } from "@urahn/core";
import {
  FileAudioIcon,
  FileIcon,
  FileQuestionIcon,
  FileTextIcon,
  FileVideoIcon,
  ImageIcon,
  PlayIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { kindOfItem } from "./logic";

const KIND_ICON: Record<MediaKind, LucideIcon> = {
  audio: FileAudioIcon,
  file: FileIcon,
  image: ImageIcon,
  pdf: FileTextIcon,
  text: FileTextIcon,
  video: FileVideoIcon,
};

/** File-type icon for media without a thumbnail. */
export const MediaIcon = ({
  item,
  className,
}: {
  item: Pick<MediaItem, "mimeType" | "fileExtension">;
  className: string;
}) => {
  const Icon = KIND_ICON[kindOfItem(item)];
  return <Icon aria-hidden="true" className={className} />;
};

/** The title, else the file's name: without the folders it once lay in. */
export const mediaTitleOf = (item: MediaItem): string =>
  item.title || fileNameOfPath(item.originalName ?? "") || item.sha256;

interface MediaThumbProps {
  item: MediaItem;
  /** Shown under the icon of items without a thumbnail. */
  caption?: string;
  iconClassName?: string;
}

/**
 * The picture of a media tile: the thumbnail (videos: their poster frame
 * with a play glyph) or, without one, a kind icon and the extension badge.
 * Fills its parent, which must be `relative`.
 */
export const MediaThumb = ({
  item,
  caption,
  iconClassName = "size-8",
}: MediaThumbProps) => {
  const { t } = useTranslation("media");
  const kind = kindOfItem(item);
  if (!hasMediaFile(item)) {
    return (
      <span className="flex size-full flex-col items-center justify-center gap-1">
        <FileQuestionIcon
          aria-hidden="true"
          className={`text-muted-foreground ${iconClassName}`}
        />
        <span className="text-muted-foreground px-1 text-center text-[0.6875rem]">
          {t("missing.badge")}
        </span>
      </span>
    );
  }
  if (!item.thumbnailDataUrl) {
    return (
      <span className="flex size-full flex-col items-center justify-center gap-1">
        <MediaIcon
          className={`text-muted-foreground ${iconClassName}`}
          item={item}
        />
        {caption ? (
          <span className="text-muted-foreground line-clamp-2 px-1 text-center text-[0.6875rem] break-all">
            {caption}
          </span>
        ) : null}
        <span className="bg-background/85 text-muted-foreground border-border absolute start-1 bottom-1 rounded border px-1 text-[0.625rem] leading-4 font-medium tracking-wide">
          <span className="sr-only">{t(`kind.${kind}`)} </span>
          {item.fileExtension.toUpperCase()}
        </span>
      </span>
    );
  }
  return (
    <>
      <img
        alt=""
        className="size-full object-cover"
        decoding="async"
        height={item.height ?? undefined}
        src={item.thumbnailDataUrl}
        width={item.width ?? undefined}
      />
      {kind === "video" ? (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="bg-background/85 text-foreground rounded-full p-1.5">
            <PlayIcon aria-hidden="true" className="size-4 fill-current" />
          </span>
          <span className="sr-only">{t("kind.video")}</span>
        </span>
      ) : null}
    </>
  );
};
