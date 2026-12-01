import { Button } from "@ui-sdk/react/button";
import { createParts } from "@ui-sdk/react/primitive";
import { MaximizeIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { canvas, createCanvasController } from "./canvas";
import type { CanvasController, CanvasOptions } from "./canvas";

const parts = createParts(canvas, {
  minimap: "div",
  "minimap-view": "div",
  pane: "div",
  root: "div",
  world: "div",
});

const PERCENT = 100;
/** Phone-sized touch targets; no effect from `md` upwards. */
const TOUCH = "max-md:size-11";

const ZoomControls = ({ controller }: { controller: CanvasController }) => {
  const { t } = useTranslation("common");
  return (
    <div className="border-border bg-elevated absolute start-3 bottom-3 flex items-center gap-1 rounded-lg border p-1 shadow-sm md:flex-col">
      <Button
        aria-label={t("canvas.zoomIn")}
        className={TOUCH}
        data-variant="ghost"
        onClick={() => {
          controller.zoomIn();
        }}
      >
        <PlusIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={t("canvas.zoomOut")}
        className={TOUCH}
        data-variant="ghost"
        onClick={() => {
          controller.zoomOut();
        }}
      >
        <MinusIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={t("canvas.fit")}
        className={TOUCH}
        data-variant="ghost"
        onClick={() => {
          controller.fit({ animate: true });
        }}
      >
        <MaximizeIcon aria-hidden="true" />
      </Button>
    </div>
  );
};

interface CanvasProps extends Omit<CanvasOptions, "zoomMessage"> {
  /** Accessible name of the surface. */
  label: string;
  /** How to move around with the keyboard. */
  description?: string;
  /** Legend, minimap and other chrome that stays put while the world moves. */
  overlay?: ReactNode;
  /** The world: everything in here is placed in canvas units. */
  children: ReactNode;
}

/**
 * The surface every tree view draws on: drag or scroll to pan, pinch or
 * Ctrl + scroll to zoom, `+` / `−` / `0` from the keyboard, and the
 * browser's find in page brings matches into view.
 */
export const Canvas = ({
  label,
  description,
  overlay,
  children,
  controller,
  ...options
}: CanvasProps) => {
  const { t } = useTranslation("common");
  const own = useMemo(() => createCanvasController(), []);
  const handle = controller ?? own;
  return (
    <parts.Root
      {...options}
      aria-description={description}
      aria-label={label}
      className="tilia-canvas absolute inset-0"
      controller={handle}
      zoomMessage={(zoom) =>
        t("canvas.zoomLevel", { percent: Math.round(zoom * PERCENT) })
      }
    >
      <parts.Pane>
        <parts.World>{children}</parts.World>
      </parts.Pane>
      {overlay}
      <ZoomControls controller={handle} />
    </parts.Root>
  );
};

interface CanvasMinimapProps {
  label: string;
  width: number;
  height: number;
  children: ReactNode;
}

/** A small map of the whole canvas; press or drag on it to move the view. */
export const CanvasMinimap = ({
  label,
  width,
  height,
  children,
}: CanvasMinimapProps) => (
  <parts.Minimap
    aria-label={label}
    className="border-border bg-elevated absolute end-3 bottom-3 cursor-pointer rounded-lg border shadow-sm"
    style={{ height, width }}
  >
    {children}
    <parts.MinimapView className="bg-foreground/10 border-foreground/40 pointer-events-none rounded-xs border" />
  </parts.Minimap>
);
