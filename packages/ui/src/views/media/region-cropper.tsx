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
  /** The region as the page holds it (fractions of the picture). */
  region: CropRect;
  /** Called with the region, as stored, once a drag or key press ends. */
  onCommit: (region: CropRect) => void;
  /** Called when the picture cannot be shown. */
  onError: () => void;
  /** A round selection that stays as wide as high: a face for a portrait. */
  round?: boolean;
}

const sameRegion = (a: CropRect, b: CropRect): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/**
 * Marks a region on a picture by dragging: move the selection, pull its
 * edges, or use the arrow keys. Regions are stored as fractions, so any
 * rendition of the picture will do. The cropper shows `region`, so a step
 * back on the page moves the selection too; only while a drag is under way
 * does it show the selection as it moves, and after it until the page's
 * region has taken it.
 */
export const RegionCropper = ({
  label,
  alt,
  source,
  region,
  onCommit,
  onError,
  round = false,
}: RegionCropperProps) => {
  const { t } = useTranslation("media");
  const size = usePixelSize(source, onError);
  // The selection as the user last moved it, in pixels: shown until the
  // page's region follows (the draft is written after the commit), so the
  // selection does not jump back in between.
  const [moving, setMoving] = useState<CropRect | null>(null);
  const [followed, setFollowed] = useState(region);
  if (!sameRegion(followed, region)) {
    // The page's region changed (a commit arrived, a step back): show it.
    setFollowed(region);
    setMoving(null);
  }
  if (!size) {
    return null;
  }
  return (
    <ImageCropper
      aria-label={label}
      aspectRatio={round ? 1 : undefined}
      shape={round ? "circle" : undefined}
      crop={moving ?? regionToPixels(region, size)}
      minHeight={MIN_SIDE}
      minWidth={MIN_SIDE}
      onCropChange={(crop, details) => {
        if (TURNS.has(details.reason)) {
          details.cancel();
          return;
        }
        if (details.reason !== "image-load") {
          setMoving(crop);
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
