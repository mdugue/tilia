import { Button } from "@ui-sdk/react/button";
import { fileNameOfPath, hasMediaFile, playbackCopyOf } from "@urahn/core";
import type { MediaItem, MediaKind, MediaLink } from "@urahn/core";

import { useFullViewNeeds } from "../../components/full-view-button";
import { PictureStage } from "../../components/picture-stage";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { useRecordWording } from "../sources/record-link";
import { describeRecord } from "../sources/record-ref";
import { cropToPercent, dragOutEntry, formatBytes, kindOfItem } from "./logic";
import {
  AudioPlayer,
  PdfViewer,
  PreviewNotice,
  SaveCopyButton,
  TextViewer,
  VideoPlayer,
} from "./players";
import { mediaTitleOf } from "./thumb";
import { useOriginal } from "./use-original";
import type { Original } from "./use-original";

const Region = ({ link }: { link: MediaLink }) => {
  const snapshot = useSnapshot();
  const wording = useRecordWording();
  if (!link.cropRect) {
    return null;
  }
  const rect = cropToPercent(link.cropRect);
  const { label } = describeRecord(
    snapshot,
    { id: link.targetId, kind: link.targetKind },
    wording
  );
  return (
    <div
      className="border-primary pointer-events-none absolute rounded-sm shadow-[0_0_0_calc(1px/var(--canvas-zoom))_var(--ui-background)] [--canvas-zoom:inherit]"
      style={{
        // As thin at every zoom.
        borderWidth: "calc(2px / var(--canvas-zoom))",
        height: `${rect.height}%`,
        left: `${rect.x}%`,
        top: `${rect.y}%`,
        width: `${rect.width}%`,
      }}
    >
      <span
        className="bg-primary text-primary-foreground absolute start-0 top-0 origin-top-left truncate rounded-br-sm px-1 text-xs leading-5 whitespace-nowrap [--canvas-zoom:inherit]"
        style={{
          maxWidth: "calc(100% * var(--canvas-zoom))",
          scale: "calc(1 / var(--canvas-zoom))",
        }}
      >
        {label}
      </span>
    </div>
  );
};

interface ImagePreviewProps {
  item: MediaItem;
  links: readonly MediaLink[];
  source: string;
  /** Shown while the thumbnail stands in for the original. */
  note: string | null;
}

/** The image, to zoom into, with the linked regions drawn on top. */
const ImagePreview = ({ item, links, source, note }: ImagePreviewProps) => (
  <figure className="absolute inset-0 m-0">
    <PictureStage
      alt={mediaTitleOf(item)}
      height={item.height}
      morph={{ hero: true, id: item.id, section: "media" }}
      onDragOut={(event) => {
        // Onto the desktop or into a folder: the original, under its name.
        if (source.startsWith("blob:")) {
          event.dataTransfer.setData("DownloadURL", dragOutEntry(item, source));
        }
      }}
      source={source}
      width={item.width}
    >
      {links.map((link) => (
        <Region key={link.id} link={link} />
      ))}
    </PictureStage>
    {note ? (
      <figcaption className="text-muted-foreground bg-elevated/90 pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit rounded-md px-2 py-0.5 text-xs">
        {note}
      </figcaption>
    ) : null}
  </figure>
);

/** Kinds whose original is read into memory to show them. */
const LOADED_KINDS: ReadonlySet<MediaKind> = new Set([
  "audio",
  "image",
  "pdf",
  "text",
  "video",
]);

interface PreviewProps {
  item: MediaItem;
  links: readonly MediaLink[];
  onSaveCopy: () => void;
}

interface ReadyProps extends Omit<PreviewProps, "links"> {
  kind: MediaKind;
  isCopy: boolean;
  original: Extract<Original, { status: "ready" }>;
}

/** The viewer for a loaded original, by kind; an image has its own. */
const ReadyPreview = ({
  item,
  isCopy,
  kind,
  onSaveCopy,
  original,
}: ReadyProps) => {
  const player = { item, onSaveCopy, url: original.url };
  if (kind === "video") {
    return (
      // Keyed by source: a fresh player (and error state) for the copy.
      <VideoPlayer
        {...player}
        codec={original.codec}
        isCopy={isCopy}
        key={original.url}
      />
    );
  }
  if (kind === "audio") {
    return <AudioPlayer {...player} />;
  }
  if (kind === "pdf") {
    return <PdfViewer {...player} />;
  }
  return original.text ? <TextViewer preview={original.text} /> : null;
};

/**
 * Large preview by kind: image (with regions), video and audio players,
 * PDF, plain text; anything else gets an icon and "Save a copy".
 */
export const Preview = ({ item, links, onSaveCopy }: PreviewProps) => {
  const { t } = useTranslation("media");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const kind = kindOfItem(item);
  // A video with a playback copy is played from the copy; everything else
  // (title, links, "Save a copy") stays with the original.
  const copy = kind === "video" ? playbackCopyOf(snapshot, item.id) : null;
  const { original, load } = useOriginal(copy ?? item, LOADED_KINDS.has(kind));
  const saveCopy = <SaveCopyButton onSaveCopy={onSaveCopy} />;
  useFullViewNeeds(
    kind === "image" &&
      (original.status === "ready" ||
        original.status === "loading" ||
        (original.status === "missing" && item.thumbnailDataUrl !== null))
  );

  if (!LOADED_KINDS.has(kind)) {
    return (
      <PreviewNotice action={saveCopy} item={item}>
        <p className="m-0">
          {t("preview.unavailable", {
            type: item.fileExtension.toUpperCase(),
          })}
        </p>
      </PreviewNotice>
    );
  }
  const missing = hasMediaFile(item)
    ? t("preview.missing")
    : t("missing.preview", { name: fileNameOfPath(item.originalName ?? "") });
  const note = original.status === "missing" ? missing : t("preview.loading");
  const isReady = original.status === "ready";
  const picture = isReady ? original.url : item.thumbnailDataUrl;
  if (kind === "image" && picture && original.status !== "deferred") {
    // One stage for the thumbnail and the original that takes its place, so
    // what is zoomed into meanwhile stays. Only a file whose row does not say
    // how large it is starts anew: the thumbnail has told its own size.
    return (
      <ImagePreview
        item={item}
        key={item.width && item.height ? item.id : picture}
        links={links}
        note={isReady ? null : note}
        source={picture}
      />
    );
  }
  if (original.status === "ready") {
    return (
      <ReadyPreview
        isCopy={copy !== null}
        item={item}
        kind={kind}
        onSaveCopy={onSaveCopy}
        original={original}
      />
    );
  }
  if (original.status === "deferred") {
    return (
      <PreviewNotice
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button data-variant="solid" onClick={load}>
              {t("actions.load")}
            </Button>
            {saveCopy}
          </div>
        }
        item={item}
      >
        <p className="m-0">
          {t("preview.large", { size: formatBytes(item.byteSize, locale) })}
        </p>
      </PreviewNotice>
    );
  }
  return (
    <PreviewNotice item={item}>
      <p className="m-0">{note}</p>
    </PreviewNotice>
  );
};
