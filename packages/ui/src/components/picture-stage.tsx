import { useMemo, useState } from "react";
import type { DragEvent, ReactNode } from "react";

import { useTranslation } from "../i18n";
import { createCanvasController } from "./canvas/canvas";
import { Canvas } from "./canvas/canvas-parts";
import { Morph } from "./morph";
import type { MorphAt } from "./morph";

/** Four screen pixels for one of the file: closer shows nothing more. */
const MAX_ZOOM = 4;

interface PictureSize {
  width: number;
  height: number;
}

interface PictureStageProps {
  /** Names the picture. */
  alt: string;
  source: string;
  /** The size of the original, also while a thumbnail stands in for it. */
  width: number | null;
  height: number | null;
  /** The place the picture's page opens from and closes into. */
  morph?: MorphAt;
  /** Lets the whole picture be dragged out of the window. */
  onDragOut?: (event: DragEvent<HTMLImageElement>) => void;
  /** Marks drawn on the picture; `[--canvas-zoom:inherit]` tells its zoom. */
  children?: ReactNode;
}

/**
 * A scan or a photo to look at closely, filling the box around it: a pinch
 * (fingers or trackpad), the mouse wheel, a double press, the buttons or
 * `+` / `−` zoom, and dragging moves what is larger than the box.
 */
export const PictureStage = ({
  alt,
  source,
  width,
  height,
  morph,
  onDragOut,
  children,
}: PictureStageProps) => {
  const { t } = useTranslation("common");
  const controller = useMemo(() => createCanvasController(), []);
  const [loaded, setLoaded] = useState<PictureSize | null>(null);
  const size = width && height ? { height, width } : loaded;
  const draggable = onDragOut !== undefined;
  if (!size) {
    // A file whose row does not say how large it is says so itself.
    return (
      <img
        alt={alt}
        className="absolute inset-0 m-auto max-h-full max-w-full p-6"
        onLoad={({ currentTarget: { naturalHeight, naturalWidth } }) => {
          // A drawing (SVG) may have no size of its own; it stays as it is.
          if (naturalHeight > 0 && naturalWidth > 0) {
            setLoaded({ height: naturalHeight, width: naturalWidth });
          }
        }}
        src={source}
      />
    );
  }
  const picture = (
    <div className="relative [--canvas-zoom:inherit]" style={size}>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a picture is draggable by itself; this only names the file */}
      <img
        alt={alt}
        className="block size-full max-w-none object-contain shadow-sm"
        draggable={draggable}
        onDragStart={(event) => {
          // Close up, a drag moves the picture under the frame instead.
          if (event.currentTarget.closest("[data-picture][data-whole]")) {
            onDragOut?.(event);
          } else {
            event.preventDefault();
          }
        }}
        src={source}
      />
      {children}
    </div>
  );
  return (
    <Canvas
      bounds={{ bottom: size.height, left: 0, right: size.width, top: 0 }}
      controller={controller}
      description={t("canvas.pictureHint")}
      fitMaxZoom={1}
      key={`${size.width}x${size.height}`}
      label={alt}
      maxZoom={MAX_ZOOM}
      picture
    >
      {morph ? (
        <Morph at={morph} part="figure">
          {picture}
        </Morph>
      ) : (
        picture
      )}
    </Canvas>
  );
};
