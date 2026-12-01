import { LogicalPosition } from "@tauri-apps/api/dpi";
import { Menu } from "@tauri-apps/api/menu";
import type {
  MenuItemOptions,
  PredefinedMenuItemOptions,
} from "@tauri-apps/api/menu";
import { ask } from "@tauri-apps/plugin-dialog";
import { setNativeBridge } from "@tilia/ui";
import type { NativeConfirmOptions, NativeMenuEntry } from "@tilia/ui";

import { notifyWhenAway, showProgress } from "./activity";

/** `ask()` arguments: the system shows the title in bold above the text. */
export const askArguments = (
  options: NativeConfirmOptions
): [
  message: string,
  options: { title?: string; okLabel?: string; cancelLabel?: string },
] => {
  const labels = {
    cancelLabel: options.cancelLabel,
    okLabel: options.confirmLabel,
  };
  return options.description
    ? [options.description, { ...labels, title: options.title }]
    : [options.title, labels];
};

export const toMenuItems = (
  entries: readonly NativeMenuEntry[]
): (MenuItemOptions | PredefinedMenuItemOptions)[] =>
  entries.map((entry) =>
    entry.type === "separator"
      ? { item: "Separator" }
      : {
          action: entry.run,
          enabled: !entry.disabled,
          id: entry.id,
          text: entry.label,
        }
  );

let openMenu: Menu | null = null;

const showContextMenu = async (
  entries: readonly NativeMenuEntry[],
  at: { x: number; y: number }
): Promise<void> => {
  // The previous menu is only released now: its actions arrive after it closed.
  await openMenu?.close();
  openMenu = await Menu.new({ items: toMenuItems(entries) });
  await openMenu.popup(new LogicalPosition(at.x, at.y));
};

/**
 * Questions and context menus are drawn by the system, not the webview;
 * long work shows on the app icon.
 */
export const installNativeBridge = (): void => {
  setNativeBridge({
    confirm: async (options) => await ask(...askArguments(options)),
    contextMenu: (entries, at) => {
      void showContextMenu(entries, at);
    },
    notify: (notice) => {
      void notifyWhenAway(notice);
    },
    progress: showProgress,
  });
};
