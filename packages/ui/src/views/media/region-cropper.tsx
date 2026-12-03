import {
  ImageCropper,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "@ui-sdk/react/image-cropper";
import type { CropRect } from "@urahn/core";
import { useEffect, useEffectEvent, useState } from "react";

import { useTranslation } from "../../i18n";
import { regionFromPixels, regionToPixels } from "./logic";
import type { PixelSize } from "./logic";

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
/**
 * Smallest selection, in pixels of the picture that is shown. Small, since
 * that picture may be a thumbnail of a large scan with small faces on it.
 */
const MIN_SIDE = 2;
/** Regions have no orientation of their own, so the picture stays as it is. */
const TURNS = new Set(["rotate-key", "rotate-press", "flip-press"]);

/**
 * The pixel size of `source`; `null` until the picture has loaded.
 * `onError` is told when it cannot be shown at all.
 */
const usePixelSize = (
  source: string,
  onError: () => void
): PixelSize | null => {
  const [size, setSize] = useState<PixelSize | null>(null);
  const failed = useEffectEvent(onError);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.addEventListener("load", () => {
      if (!cancelled) {
        setSize({ height: image.naturalHeight, width: image.naturalWidth });
      }
    });
    image.addEventListener("error", () => {
      if (!cancelled) {
        failed();
      }
    });
    image.src = source;
    return () => {
      cancelled = true;
    };
  }, [source]);
  return size;
};

interface RegionCropperProps {
  /** Accessible name of the cropper. */
  label: string;
  /** Describes the picture for screen readers. */
  alt: string;
  /** The picture to mark the region on. */
  source: string;
  /** The region at first, as stored (fractions of the picture). */
  initial: CropRect;
  /** Called with the region, as stored, once the user has changed it. */
  onCommit: (region: CropRect) => void;
  /** Called when the picture cannot be shown. */
  onError: () => void;
}

/**
 * Marks a region on a picture by dragging: move the selection, pull its
 * edges, or use the arrow keys. Regions are stored as fractions, so any
 * rendition of the picture will do.
 */
export const RegionCropper = ({
  label,
  alt,
  source,
  initial,
  onCommit,
  onError,
}: RegionCropperProps) => {
  const { t } = useTranslation("media");
  const size = usePixelSize(source, onError);
  if (!size) {
    return null;
  }
  return (
    <ImageCropper
      aria-label={label}
      defaultCrop={regionToPixels(initial, size)}
      minHeight={MIN_SIDE}
      minWidth={MIN_SIDE}
      onCropChange={(_crop, details) => {
        if (TURNS.has(details.reason)) {
          details.cancel();
        }
      }}
      onCropCommit={(crop) => {
        onCommit(regionFromPixels(crop, size));
      }}
      src={source}
    >
      <ImageCropperViewport>
        <ImageCropperImage alt={alt} />
        <ImageCropperSelection aria-label={t("regions.selection")}>
          <ImageCropperGrid />
        </ImageCropperSelection>
        {HANDLES.map((position) => (
          <ImageCropperHandle
            aria-label={t(`regions.handle.${position}`)}
            key={position}
            position={position}
          />
        ))}
      </ImageCropperViewport>
    </ImageCropper>
  );
};
