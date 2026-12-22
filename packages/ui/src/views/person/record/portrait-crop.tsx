import { Button } from "@ui-sdk/react/button";
import type { CropRect, MediaItem } from "@urahn/core";
import { ImageIcon, ScanFaceIcon } from "lucide-react";
import { useState } from "react";

import { useTranslation } from "../../../i18n";
import { RegionCropper } from "../../media/region-cropper";
import { mediaTitleOf } from "../../media/thumb";
import { useOriginal } from "../../media/use-original";

/** Share of the shorter side the circle takes before it was ever moved. */
const START_SHARE = 0.8;
const HALF = 2;

/** On an upright picture the face is above the middle: about here, from the top. */
const FACE_HEIGHT = 0.38;

/**
 * The circle to start from: in the middle of a picture that lies across,
 * and where the face usually is on one that stands upright.
 */
const startRegion = (item: MediaItem): CropRect => {
  const width = item.width ?? 1;
  const height = item.height ?? 1;
  const side = Math.min(width, height) * START_SHARE;
  const middle = height > width ? height * FACE_HEIGHT : height / HALF;
  return {
    height: side / height,
    width: side / width,
    x: (width - side) / HALF / width,
    y: Math.max(0, middle - side / HALF) / height,
  };
};

/** The shape of the picture, where the file's size is known. */
const aspectOf = (item: MediaItem): string | undefined =>
  item.width && item.height ? `${item.width} / ${item.height}` : undefined;

interface PortraitCropProps {
  /** The picture that is the portrait. */
  item: MediaItem;
  /** Where the person is on it, as the page holds it. */
  region: CropRect | null;
  onChange: (region: CropRect | null) => void;
  /** Opens the file picker for another picture. */
  onPick: () => void;
  busy: boolean;
}

/**
 * Says where the face is on the portrait: a circle to move and to size
 * on the picture itself. The picture stays whole; the region is kept with
 * the person's link to it (D-131), so every place that shows the person's
 * face shows this part.
 */
export const PortraitCrop = ({
  item,
  region,
  onChange,
  onPick,
  busy,
}: PortraitCropProps) => {
  const { t } = useTranslation("persons");
  const { original } = useOriginal(item, true);
  const [failed, setFailed] = useState(false);
  // The small picture stands in only where the file itself is not there;
  // while the file loads nothing is shown, so the circle is not moved on
  // a picture that is about to be replaced.
  const fallback = original.status === "loading" ? null : item.thumbnailDataUrl;
  const source = original.status === "ready" ? original.url : fallback;
  const awaited = original.status === "loading" || Boolean(source);
  return (
    <div className="flex max-w-xs flex-col gap-2 pb-4">
      {awaited && !failed ? (
        // The picture's room from the start: the panel unfolds to its full
        // height while the file is still being read.
        <div style={{ aspectRatio: aspectOf(item) }}>
          {source ? (
            <RegionCropper
              alt={mediaTitleOf(item)}
              label={t("edit.portrait.crop")}
              onCommit={onChange}
              onError={() => {
                setFailed(true);
              }}
              region={region ?? startRegion(item)}
              round
              source={source}
            />
          ) : null}
        </div>
      ) : null}
      <p className="text-muted-foreground m-0 text-xs">
        {t(failed ? "edit.portrait.cropFailed" : "edit.portrait.cropHint")}
      </p>
      <div className="-ms-2 flex flex-wrap items-center gap-x-2">
        {region ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              onChange(null);
            }}
          >
            <ScanFaceIcon aria-hidden="true" />
            {t("edit.portrait.whole")}
          </Button>
        ) : null}
        <Button data-variant="ghost" disabled={busy} onClick={onPick}>
          <ImageIcon aria-hidden="true" />
          {t("edit.portrait.other")}
        </Button>
      </div>
    </div>
  );
};
