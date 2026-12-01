/*
 * What a native shell can draw instead of the UI: questions and context
 * menus. The shell registers presenters here; without one, ui-sdk draws.
 * Like the shell API, this keeps the UI free of any Tauri import.
 */

export interface NativeConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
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

export interface NativeBridge {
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
