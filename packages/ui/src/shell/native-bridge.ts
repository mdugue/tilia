/*
 * What a native shell can draw instead of the UI: questions, context
 * menus, progress on the app icon and system notifications. The shell registers presenters here; without one, ui-sdk draws.
 * Like the shell API, this keeps the UI free of any Tauri import.
 */

export interface NativeConfirmOptions {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Agreeing deletes or discards something: warn and mark the button. */
  destructive: boolean;
}

export type NativeMenuEntry =
  | { type: "separator" }
  | {
      type: "item";
      id: string;
      label: string;
      disabled?: boolean;
      run: () => void;
    };

export interface NativeNotice {
  title: string;
  body?: string;
}

export interface NativeBridge {
  /**
   * Progress of long work on the app icon (Dock, taskbar): 0..1, `null`
   * while the end is unknown, `"none"` once it is over.
   */
  progress?: (fraction: number | null | "none") => void;
  /** Tells the user that long work ended while the window was in the back. */
  notify?: (notice: NativeNotice) => void;
  /**
   * Lets the window fill the screen, or gives it back. Resolves `true` when
   * that changed the window: one that was full already is left so.
   */
  fillScreen?: (full: boolean) => Promise<boolean>;
  /** Asks in a system dialog; resolves `true` when the user agrees. */
  confirm?: (options: NativeConfirmOptions) => Promise<boolean>;
  /** Shows a system menu at a point in the window, in CSS pixels. */
  contextMenu?: (
    entries: readonly NativeMenuEntry[],
    at: { x: number; y: number }
  ) => void;
}

let bridge: NativeBridge = {};

export const setNativeBridge = (next: NativeBridge): void => {
  bridge = next;
};

export const getNativeBridge = (): NativeBridge => bridge;
