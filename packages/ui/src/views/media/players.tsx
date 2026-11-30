import type { MediaItem, VideoCodec } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { usePlatform } from "../../state/app";
import {
  effectiveMimeType,
  formatBytes,
  playbackHintOf,
  TEXT_PREVIEW_LIMIT_BYTES,
} from "./logic";
import type { TextPreview } from "./logic";
import { PlaybackCopyOffer } from "./playback-offer";
import { MediaIcon, mediaTitleOf } from "./thumb";

interface NoticeProps {
  item: MediaItem;
  children: ReactNode;
  action?: ReactNode;
}

/** Icon, a calm explanation and an optional action instead of a preview. */
export const PreviewNotice = ({ item, children, action }: NoticeProps) => (
  <div className="border-border bg-muted text-muted-foreground flex flex-col items-center gap-3 rounded-lg border px-4 py-10 text-center text-sm">
    <MediaIcon className="size-10" item={item} />
    <div className="flex max-w-prose flex-col gap-1">{children}</div>
    {action}
  </div>
);

export const SaveCopyButton = ({ onSaveCopy }: { onSaveCopy: () => void }) => {
  const { t } = useTranslation("media");
  return (
    <Button onClick={onSaveCopy}>
      <DownloadIcon aria-hidden="true" />
      {t("actions.saveCopy")}
    </Button>
  );
};

interface PlayerProps {
  item: MediaItem;
  url: string;
  onSaveCopy: () => void;
}

interface CannotPlayProps extends Pick<PlayerProps, "item" | "onSaveCopy"> {
  /** Videos can get a playback copy; audio cannot. */
  offerCopy?: boolean;
}

/** Shown when the engine reports that it cannot play the file. */
const CannotPlay = ({ item, onSaveCopy, offerCopy }: CannotPlayProps) => {
  const { t } = useTranslation("media");
  const { derivatives, kind } = usePlatform();
  // Only platforms with a converter offer the copy.
  const canCopy = Boolean(offerCopy && derivatives.derive);
  const hint = playbackHintOf(effectiveMimeType(item), kind);
  return (
    <PreviewNotice
      action={
        <div className="flex flex-col items-center gap-3">
          {canCopy ? <PlaybackCopyOffer item={item} /> : null}
          <SaveCopyButton onSaveCopy={onSaveCopy} />
        </div>
      }
      item={item}
    >
      <p className="text-foreground m-0">{t(`preview.cannotPlay.${kind}`)}</p>
      <p className="m-0">
        {canCopy ? t("playback.hint") : t(`preview.cannotPlayHint.${hint}`)}
      </p>
    </PreviewNotice>
  );
};

const HEVC_TYPE = 'video/mp4; codecs="hvc1.1.6.L93.B0"';

/** Whether this engine says it can decode the codec; unknown counts as yes. */
const canDecode = (codec: VideoCodec | null): boolean =>
  codec !== "hevc" ||
  typeof document === "undefined" ||
  document.createElement("video").canPlayType(HEVC_TYPE) !== "";

interface VideoPlayerProps extends PlayerProps {
  codec: VideoCodec | null;
  /** The playback copy is shown instead of the original. */
  isCopy: boolean;
}

type VideoProblem = "none" | "error" | "audioOnly";

export const VideoPlayer = ({
  item,
  url,
  onSaveCopy,
  codec,
  isCopy,
}: VideoPlayerProps) => {
  const { t } = useTranslation("media");
  const { derivatives } = usePlatform();
  // HEVC the engine declares undecodable is not even tried.
  const [problem, setProblem] = useState<VideoProblem>(() =>
    canDecode(codec) ? "none" : "error"
  );
  if (problem === "error") {
    return (
      <CannotPlay item={item} offerCopy={!isCopy} onSaveCopy={onSaveCopy} />
    );
  }
  const checkPicture = (event: SyntheticEvent<HTMLVideoElement>) => {
    // Engines without the video codec may still play the sound track.
    if (event.currentTarget.videoWidth === 0) {
      setProblem("audioOnly");
    }
  };
  return (
    <figure className="m-0 flex flex-col items-center gap-2">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the user's own home videos come without a caption track */}
      <video
        aria-label={mediaTitleOf(item)}
        className="border-border block max-h-[70dvh] w-auto max-w-full rounded-lg border bg-black"
        controls
        height={item.height ?? undefined}
        onError={() => {
          setProblem("error");
        }}
        onLoadedMetadata={checkPicture}
        playsInline
        poster={item.thumbnailDataUrl ?? undefined}
        preload="metadata"
        src={url}
        width={item.width ?? undefined}
      />
      {problem === "audioOnly" ? (
        <figcaption className="text-muted-foreground flex max-w-prose flex-col items-center gap-2 text-center text-sm">
          {t("preview.audioOnly")}
          {isCopy || !derivatives.derive ? null : (
            <PlaybackCopyOffer item={item} />
          )}
          <SaveCopyButton onSaveCopy={onSaveCopy} />
        </figcaption>
      ) : null}
      {isCopy ? (
        <figcaption className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <span className="border-border bg-muted rounded-full border px-2 py-0.5">
            {t("playback.badge")}
          </span>
          <button
            className="text-primary cursor-pointer underline"
            onClick={onSaveCopy}
            type="button"
          >
            {t("playback.saveOriginal")}
          </button>
        </figcaption>
      ) : null}
    </figure>
  );
};

export const AudioPlayer = ({ item, url, onSaveCopy }: PlayerProps) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <CannotPlay item={item} onSaveCopy={onSaveCopy} />;
  }
  return (
    <div className="border-border bg-muted flex flex-col items-center gap-4 rounded-lg border px-4 py-8">
      <MediaIcon className="text-muted-foreground size-10" item={item} />
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the user's own recordings come without a caption track; the transcription field below serves as transcript */}
      <audio
        aria-label={mediaTitleOf(item)}
        className="w-full max-w-xl"
        controls
        onError={() => {
          setFailed(true);
        }}
        preload="metadata"
        src={url}
      />
    </div>
  );
};

export const PdfViewer = ({ item, url, onSaveCopy }: PlayerProps) => {
  const { t } = useTranslation("media");
  const { kind } = usePlatform();
  return (
    <div className="flex flex-col gap-2">
      <object
        aria-label={mediaTitleOf(item)}
        className="border-border bg-muted block h-[70dvh] w-full rounded-lg border"
        data={url}
        type="application/pdf"
      >
        <PreviewNotice item={item}>
          <p className="m-0">
            {t("preview.unavailable", {
              type: item.fileExtension.toUpperCase(),
            })}
          </p>
        </PreviewNotice>
      </object>
      <p className="text-muted-foreground m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {t("preview.pdf.fallback")}
        {kind === "web" ? (
          <a href={url} rel="noopener noreferrer" target="_blank">
            {t("preview.pdf.open")}
          </a>
        ) : null}
        <button
          className="text-primary cursor-pointer underline"
          onClick={onSaveCopy}
          type="button"
        >
          {t("actions.saveCopy")}
        </button>
      </p>
    </div>
  );
};

export const TextViewer = ({ preview }: { preview: TextPreview }) => {
  const { t } = useTranslation("media");
  const locale = useLocale();
  return (
    <figure className="m-0 flex flex-col gap-2">
      <pre className="border-border bg-elevated tilia-scroll m-0 max-h-[70dvh] overflow-auto rounded-lg border p-4 text-xs leading-relaxed break-words whitespace-pre-wrap">
        {preview.text}
      </pre>
      {preview.truncated ? (
        <figcaption className="text-muted-foreground text-xs">
          {t("preview.textTruncated", {
            size: formatBytes(TEXT_PREVIEW_LIMIT_BYTES, locale),
          })}
        </figcaption>
      ) : null}
    </figure>
  );
};
