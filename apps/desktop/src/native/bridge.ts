import { invoke } from "@tauri-apps/api/core";
import { LogicalPosition } from "@tauri-apps/api/dpi";
import { Menu } from "@tauri-apps/api/menu";
import type {
  MenuItemOptions,
  PredefinedMenuItemOptions,
} from "@tauri-apps/api/menu";
import { ask } from "@tauri-apps/plugin-dialog";
import { setNativeBridge } from "@urahn/ui";
import type { NativeConfirmOptions, NativeMenuEntry } from "@urahn/ui";

import { notifyWhenAway, showProgress } from "./activity";
import { fillScreen } from "./chrome";
import { hostPlatform } from "./platform";

/**
 * `ask()` arguments: the system shows the title in bold above the text, and
 * a warning sign when agreeing deletes something.
 */
export const askArguments = (
  options: NativeConfirmOptions
): [
  message: string,
  options: {
    title?: string;
    okLabel?: string;
    cancelLabel?: string;
    kind?: "warning";
  },
] => {
  const labels = {
    cancelLabel: options.cancelLabel,
    okLabel: options.confirmLabel,
    ...(options.destructive ? { kind: "warning" as const } : {}),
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

/**
 * macOS asks through the shell's own `NSAlert` (`question.rs`): the delete
 * button is marked as destructive and Escape cancels, which the dialog
 * plugin cannot do with labels of our own. Elsewhere the plugin is enough.
 */
export const askSystem = async (
  options: NativeConfirmOptions
): Promise<boolean> => {
  if (hostPlatform() !== "macos") {
    return await ask(...askArguments(options));
  }
  try {
    return await invoke<boolean>("ask_question", {
      question: {
        cancelLabel: options.cancelLabel,
        confirmLabel: options.confirmLabel,
        description: options.description ?? null,
        destructive: options.destructive,
        title: options.title,
      },
    });
  } catch {
    // The question still has to be asked; the plugin's dialog can do it.
    return await ask(...askArguments(options));
  }
};

let openMenu: Menu | null = null;
let menuRequests = 0;

const showContextMenu = async (
  entries: readonly NativeMenuEntry[],
  at: { x: number; y: number }
): Promise<void> => {
  // The previous menu is only released now: its actions arrive after it
  // closed. Not awaited, so the new one appears without the extra round trip.
  void openMenu?.close();
  openMenu = null;
  menuRequests += 1;
  const request = menuRequests;
  const menu = await Menu.new({ items: toMenuItems(entries) });
  if (request !== menuRequests) {
    // A later right-click overtook this one; only its menu is shown.
    await menu.close();
    return;
  }
  openMenu = menu;
  await menu.popup(new LogicalPosition(at.x, at.y));
};

/**
 * Questions and context menus are drawn by the system, not the webview;
 * long work shows on the app icon. On Windows, the in-page dialog matches
 * Windows 11 geometry, dark mode and destructive actions better than the
 * legacy Win32 MessageBox.
 */
export const installNativeBridge = (): void => {
  const platform = hostPlatform();
  setNativeBridge({
    ...(platform === "windows" ? {} : { confirm: askSystem }),
    contextMenu: (entries, at) => {
      void showContextMenu(entries, at);
    },
    fillScreen,
    notify: (notice) => {
      void notifyWhenAway(notice);
    },
    progress: showProgress,
  });
};
