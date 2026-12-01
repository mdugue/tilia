import { createParts } from "@ui-sdk/react/primitive";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import {
  LocateFixedIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
} from "lucide-react";
import { useMemo } from "react";
import type { MouseEvent, ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { openContextMenu } from "../context-menu";
import type { MenuAction } from "../context-menu";
import { canvas, createCanvasController } from "./canvas";
import type { CanvasController, CanvasOptions } from "./canvas";

const parts = createParts(canvas, {
  item: "button",
  minimap: "div",
  "minimap-view": "div",
  pane: "div",
  root: "div",
  world: "div",
});

/** What has a context menu of its own, or none at all. */
const ITEM_OR_CONTROL =
  "a, button, [role='button'], [role='link'], [data-slot='toolbar']";

const ZoomControls = ({
  controller,
  homeLabel,
}: {
  controller: CanvasController;
  homeLabel?: string;
}) => {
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
      {homeLabel === undefined ? null : (
        <ToolbarButton
          aria-label={homeLabel}
          data-variant="ghost"
          onClick={() => {
            controller.home();
          }}
        >
          <LocateFixedIcon aria-hidden="true" />
        </ToolbarButton>
      )}
    </Toolbar>
  );
};

interface CanvasProps extends Omit<CanvasOptions, "zoomMessage"> {
  /** Accessible name of the surface. */
  label: string;
  /** How to move around with the keyboard. */
  description?: string;
  /** Names the way back to `home`; without it there is no such button. */
  homeLabel?: string;
  /** Legend, minimap and other chrome that stays put while the world moves. */
  overlay?: ReactNode;
  /** Entries for the context menu of the empty surface, above the zoom ones. */
  menuActions?: () => MenuAction[];
  /** The world: everything in here is placed in canvas units. */
  children: ReactNode;
}

/**
 * The surface every tree view draws on, moved like a map: drag to pan, the
 * mouse wheel or a pinch zooms at the pointer, two fingers on a trackpad
 * pan, a double press on empty space zooms in. `+` / `−` / `0` and Home work
 * from the keyboard, and the browser's find in page brings matches into view.
 */
export const Canvas = ({
  label,
  description,
  homeLabel,
  overlay,
  menuActions,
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
      onContextMenu={(event: MouseEvent<HTMLElement>) => {
        // Only the empty surface: items and the chrome have their own.
        if (
          event.target instanceof Element &&
          event.target.closest(ITEM_OR_CONTROL) !== null
        ) {
          return;
        }
        openContextMenu(
          [
            ...(menuActions?.() ?? []),
            {
              icon: PlusIcon,
              id: "zoom-in",
              label: t("canvas.zoomIn"),
              run: () => {
                handle.zoomIn();
              },
              separated: true,
            },
            {
              icon: MinusIcon,
              id: "zoom-out",
              label: t("canvas.zoomOut"),
              run: () => {
                handle.zoomOut();
              },
            },
            {
              icon: MaximizeIcon,
              id: "fit",
              label: t("canvas.fit"),
              run: () => {
                handle.fit();
              },
            },
            ...(homeLabel === undefined
              ? []
              : [
                  {
                    icon: LocateFixedIcon,
                    id: "home",
                    label: homeLabel,
                    run: () => {
                      handle.home();
                    },
                  },
                ]),
          ],
          event
        );
      }}
      zoomMessage={(percent) => t("canvas.zoomLevel", { percent })}
    >
      <parts.Pane>
        <parts.World>{children}</parts.World>
      </parts.Pane>
      {overlay}
      <ZoomControls controller={handle} homeLabel={homeLabel} />
    </parts.Root>
  );
};

interface CanvasMinimapProps {
  width: number;
  height: number;
  children: ReactNode;
}

/** A small map of the whole canvas; press or drag on it to move the view. */
export const CanvasMinimap = ({
  width,
  height,
  children,
}: CanvasMinimapProps) => (
  <parts.Minimap style={{ height, width }}>
    {children}
    <parts.MinimapView />
  </parts.Minimap>
);

/**
 * Something on the canvas that can be focused: a person, a union, a branch
 * handle. Tab enters the canvas on one of them; left and right go to the
 * nearest one that way, up and down to the nearest row. `lead` marks the
 * one to start on, `of` a handle that is reached from its own item only.
 */
export const CanvasItem = parts.Item;
