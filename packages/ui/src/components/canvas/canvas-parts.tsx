import { createParts } from "@ui-sdk/react/primitive";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import { MaximizeIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { canvas, createCanvasController } from "./canvas";
import type { CanvasController, CanvasOptions } from "./canvas";

const parts = createParts(canvas, {
  minimap: "div",
  "minimap-view": "div",
  pane: "div",
  root: "div",
  world: "div",
});

const ZoomControls = ({ controller }: { controller: CanvasController }) => {
  const { t } = useTranslation("common");
  const mobile = useIsMobile();
  return (
    <Toolbar
      aria-label={t("canvas.zoom")}
      orientation={mobile ? "horizontal" : "vertical"}
    >
      <ToolbarButton
        aria-label={t("canvas.zoomIn")}
        data-variant="ghost"
        onClick={() => {
          controller.zoomIn();
        }}
      >
        <PlusIcon aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        aria-label={t("canvas.zoomOut")}
        data-variant="ghost"
        onClick={() => {
          controller.zoomOut();
        }}
      >
        <MinusIcon aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        aria-label={t("canvas.fit")}
        data-variant="ghost"
        onClick={() => {
          controller.fit();
        }}
      >
        <MaximizeIcon aria-hidden="true" />
      </ToolbarButton>
    </Toolbar>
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
      controller={handle}
      zoomMessage={(percent) => t("canvas.zoomLevel", { percent })}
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
  <parts.Minimap aria-label={label} style={{ height, width }}>
    {children}
    <parts.MinimapView />
  </parts.Minimap>
);
