import type { CropRect } from "@tilia/core";
import {
  ImageCropper,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "@ui-sdk/react/image-cropper";
import { useEffect, useState } from "react";

import { regionFromPixels, regionToPixels } from "./logic";

interface ImageSize {
  width: number;
  height: number;
}

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
/** Smallest selection, in pixels of the picture that is shown. */
const MIN_SIDE = 8;

/** The pixel size of `source`; `null` until the picture has loaded. */
const useImageSize = (source: string): ImageSize | null => {
  const [size, setSize] = useState<ImageSize | null>(null);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.addEventListener("load", () => {
      if (!cancelled) {
        setSize({ height: image.naturalHeight, width: image.naturalWidth });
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
  /** Called with the region, as stored, whenever the selection changes. */
  onChange: (region: CropRect) => void;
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
  onChange,
}: RegionCropperProps) => {
  const size = useImageSize(source);
  if (!size) {
    return null;
  }
  return (
    <ImageCropper
      aria-label={label}
      defaultCrop={regionToPixels(initial, size)}
      minHeight={MIN_SIDE}
      minWidth={MIN_SIDE}
      onCropChange={(crop) => {
        onChange(regionFromPixels(crop, size));
      }}
      src={source}
    >
      <ImageCropperViewport>
        <ImageCropperImage alt={alt} />
        <ImageCropperSelection>
          <ImageCropperGrid />
        </ImageCropperSelection>
        {HANDLES.map((position) => (
          <ImageCropperHandle key={position} position={position} />
        ))}
      </ImageCropperViewport>
    </ImageCropper>
  );
};
