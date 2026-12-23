import type { CropRect, MediaItem, TreeSnapshot } from "@urahn/core";
import { targetKey } from "@urahn/core";

/**
 * How a picture lies in a square frame so that the frame shows one part
 * of it: position and size of the whole picture, in sides of the frame.
 */
export interface FaceFrame {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where a drawing lays a picture whose face fills a square of `size` at `x`, `y`: by `frame`, or cut about its middle. */
export const faceIn = (
  frame: FaceFrame | null,
  x: number,
  y: number,
  size: number
) => ({
  height: size * (frame?.height ?? 1),
  preserveAspectRatio: frame ? ("none" as const) : ("xMidYMid slice" as const),
  width: size * (frame?.width ?? 1),
  x: x + size * (frame?.left ?? 0),
  y: y + size * (frame?.top ?? 0),
});

const HALF = 2;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * The frame for the region a person has on a picture (D-131). The region
 * may have any shape; the frame shows the square around its middle that
 * holds it, as far as the picture reaches. `null` without a region or
 * where the size of the picture is not known: then the picture is shown
 * whole, cut to the frame about its middle.
 */
export const faceFrame = (
  crop: CropRect | null | undefined,
  item: Pick<MediaItem, "width" | "height"> | undefined
): FaceFrame | null => {
  const width = item?.width ?? 0;
  const height = item?.height ?? 0;
  if (!crop || width <= 0 || height <= 0) {
    return null;
  }
  const side = Math.min(
    Math.max(crop.width * width, crop.height * height),
    width,
    height
  );
  if (side <= 0) {
    return null;
  }
  const left = clamp(
    (crop.x + crop.width / HALF) * width - side / HALF,
    0,
    width - side
  );
  const top = clamp(
    (crop.y + crop.height / HALF) * height - side / HALF,
    0,
    height - side
  );
  return {
    height: height / side,
    left: -left / side,
    top: -top / side,
    width: width / side,
  };
};

/** The region a person has on one of their pictures, if any. */
export const personCrop = (
  snapshot: TreeSnapshot,
  personId: string,
  mediaId: string
): CropRect | null =>
  snapshot.mediaLinksByTarget
    .get(targetKey("person", personId))
    ?.find((link) => link.mediaId === mediaId)?.cropRect ?? null;

/** A person's portrait: their main picture, small, and how it lies in a frame. */
export interface Portrayed {
  source: string;
  frame: FaceFrame | null;
}

/** The portrait every place shows for a person, or `null` without one. */
export const portraitOf = (
  snapshot: TreeSnapshot,
  personId: string
): Portrayed | null => {
  const mediaId = snapshot.persons.get(personId)?.primaryMediaId;
  const item = mediaId ? snapshot.media.get(mediaId) : undefined;
  if (!item?.thumbnailDataUrl) {
    return null;
  }
  return {
    frame: faceFrame(personCrop(snapshot, personId, item.id), item),
    source: item.thumbnailDataUrl,
  };
};
