import { useLayoutEffect } from "react";

import type { TreePicture } from "./types";

/** What works a picture out gets: around whom, and where it goes. */
export interface PictureSource<Root extends string | null = string> {
  rootId: Root;
  onPicture: (picture: TreePicture) => void;
}

/**
 * Hands a picture up to the page, before anything is painted: the canvas
 * belongs to the page and stays there while the one who draws up its picture
 * changes. While a picture is still worked out the one before stays.
 */
export const usePicture = (
  picture: TreePicture | null,
  onPicture: (picture: TreePicture) => void
): void => {
  useLayoutEffect(() => {
    if (picture) {
      onPicture(picture);
    }
  }, [picture, onPicture]);
};
