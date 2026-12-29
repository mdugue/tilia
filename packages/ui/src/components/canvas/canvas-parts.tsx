import { usePreference } from "@ui-sdk/react/preferences";
import { createParts } from "@ui-sdk/react/primitive";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import {
  FullscreenIcon,
  LocateFixedIcon,
  MinusIcon,
  PlusIcon,
} from "lucide-react";
import type { MouseEvent, ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { KeyStrip } from "../../keys/key-strip";
import { KeyTip } from "../../keys/key-tip";
import { useIsMobile } from "../../lib/use-media-query";
import { useFullView } from "../../state/full-view";
import { canvasScrollPreference } from "../../state/settings";
import { openContextMenu } from "../context-menu";
import type { MenuAction } from "../context-menu";
import { useFullViewAction } from "../full-view-button";
import { canvas } from "./canvas";
import type { CanvasController, CanvasOptions, ScreenPoint } from "./canvas";

const parts = createParts(canvas, {
  item: "button",
  minimap: "div",
  "minimap-view": "div",
  pane: "div",
  root: "div",
  world: "div",
});

/** What has a context menu of its own, or none at all. */
export const ITEM_OR_CONTROL =
  "a, button, [role='button'], [role='link'], [data-slot='toolbar']";

/**
 * Zoom in, zoom out, fit, the way home and the full view: once for the
 * buttons and the menu, where they are a group of their own after the view's entries.
 */
export const useZoomActions = (
  controller: Pick<CanvasController, "fit" | "home" | "zoomIn" | "zoomOut">,
  homeLabel: string | undefined
): MenuAction[] => {
  const { t } = useTranslation("common");
  const fullView = useFullViewAction();
  const actions: MenuAction[] = [
    {
      command: "tree.zoomIn",
      icon: PlusIcon,
      id: "zoom-in",
      label: t("canvas.zoomIn"),
      run: controller.zoomIn,
      separated: true,
    },
    {
      command: "tree.zoomOut",
      icon: MinusIcon,
      id: "zoom-out",
      label: t("canvas.zoomOut"),
      run: controller.zoomOut,
    },
    {
      command: "tree.fit",
      icon: FullscreenIcon,
      id: "fit",
      label: t("canvas.fit"),
      run: controller.fit,
    },
  ];
  if (homeLabel !== undefined) {
    actions.push({
      command: "tree.home",
      icon: LocateFixedIcon,
      id: "home",
      label: homeLabel,
      run: controller.home,
    });
  }
  if (fullView) {
    actions.push(fullView);
  }
  return actions;
};

const ZoomButton = ({
  action,
  vertical,
}: {
  action: MenuAction;
  vertical: boolean;
}) => {
  const { command, icon: Icon, id, label, run } = action;
  return (
    <KeyTip
      command={command}
      iconOnly
      label={label}
      side={vertical ? "right" : "top"}
    >
      <ToolbarButton
        aria-label={label}
        data-tool={id}
        data-variant="ghost"
        onClick={run}
      >
        {Icon ? <Icon aria-hidden="true" /> : null}
      </ToolbarButton>
    </KeyTip>
  );
};

export const ZoomControls = ({ actions }: { actions: MenuAction[] }) => {
  const { t } = useTranslation("common");
  const mobile = useIsMobile();
  return (
    <Toolbar
      aria-label={t("canvas.zoom")}
      orientation={mobile ? "horizontal" : "vertical"}
    >
      {actions.map((action) => (
        <ZoomButton action={action} key={action.id} vertical={!mobile} />
      ))}
    </Toolbar>
  );
};

interface CanvasProps extends Omit<
  CanvasOptions,
  "full" | "scroll" | "zoomMessage"
> {
  controller: CanvasController;
  /** Accessible name of the surface. */
  label: string;
  /** How to move around with the keyboard. */
  description?: string;
  /** Names the way back to `home`; without it there is no such button. */
  homeLabel?: string;
  /** Names the tree's keys at its foot while the keyboard is on it. */
  keyStrip?: boolean;
  /** Legend, minimap and other chrome that stays put while the world moves. */
  overlay?: ReactNode;
  /**
   * Entries for the context menu of the empty surface, above the zoom ones;
   * without it the browser's own menu opens.
   */
  menuActions?: () => MenuAction[];
  /**
   * A right click on the world, for a picture whose parts are not items
   * (the poster): `true` says it opened something of its own, and the
   * surface's menu stays shut.
   */
  onWorldMenu?: (target: Element, at: ScreenPoint) => boolean;
  /** The world: everything in here is placed in canvas units. */
  children: ReactNode;
}

/**
 * The surface every tree view draws on, moved like a map: drag to pan, the
 * mouse wheel or a pinch zooms at the pointer, two fingers on a trackpad
 * pan, a double press on empty space zooms in. The settings can make
 * scrolling always zoom or always pan. `+` / `−` / `0` and Home work
 * from the keyboard, and the browser's find in page brings matches into view.
 */
export const Canvas = ({
  label,
  description,
  homeLabel,
  keyStrip = false,
  overlay,
  menuActions,
  onWorldMenu,
  children,
  controller,
  ...options
}: CanvasProps) => {
  const { t } = useTranslation("common");
  const zoomActions = useZoomActions(controller, homeLabel);
  const { value: scroll } = usePreference(canvasScrollPreference);
  const full = useFullView((state) => state.on);
  return (
    <parts.Root
      {...options}
      full={full}
      scroll={scroll}
      aria-description={description}
      aria-label={label}
      controller={controller}
      onContextMenu={(event: MouseEvent<HTMLElement>) => {
        // A picture keeps the browser's own menu, which copies and saves it.
        if (!menuActions) {
          return;
        }
        // Only the empty surface: items and the chrome have their own.
        if (
          event.target instanceof Element &&
          event.target.closest(ITEM_OR_CONTROL) !== null
        ) {
          return;
        }
        if (
          event.target instanceof Element &&
          onWorldMenu?.(event.target, { x: event.clientX, y: event.clientY })
        ) {
          event.preventDefault();
          return;
        }
        openContextMenu([...menuActions(), ...zoomActions], event);
      }}
      zoomMessage={(percent) => t("canvas.zoomLevel", { percent })}
    >
      <parts.Pane>
        <parts.World>{children}</parts.World>
      </parts.Pane>
      {overlay}
      <ZoomControls actions={zoomActions} />
      {keyStrip ? <KeyStrip /> : null}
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
 * nearest one that way, up and down to the nearest row, unless the canvas
 * has an `itemMove` of its own. `lead` marks the one to start on, `of` a
 * handle that is reached from its own item only. Enter and Space press an
 * item that is a button by its role alone, as in SVG.
 */
export const CanvasItem = parts.Item;
