import { getCurrentWindow } from "@tauri-apps/api/window";
import { getShellState, shellLabel, subscribeShell } from "@urahn/ui";
import { useEffect, useState, useSyncExternalStore } from "react";

import { hostPlatform } from "./platform";

const MinimizeIcon = () => (
  <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
    <path d="M0 5h10" fill="none" stroke="currentColor" strokeWidth="1" />
  </svg>
);

const MaximizeIcon = () => (
  <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
    <rect
      fill="none"
      height="9"
      stroke="currentColor"
      strokeWidth="1"
      width="9"
      x="0.5"
      y="0.5"
    />
  </svg>
);

const RestoreIcon = () => (
  <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
    <path
      d="M2.5 2.5V0.5h7v7h-2"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    />
    <rect
      fill="none"
      height="7"
      stroke="currentColor"
      strokeWidth="1"
      width="7"
      x="0.5"
      y="2.5"
    />
  </svg>
);

const CloseIcon = () => (
  <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
    <path
      d="M0.5 0.5l9 9M9.5 0.5l-9 9"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    />
  </svg>
);

const currentLocale = () => getShellState().locale;

const CaptionControls = () => {
  const [maximized, setMaximized] = useState(false);
  // The labels follow the language.
  useSyncExternalStore(subscribeShell, currentLocale);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    const syncMaximized = async (): Promise<void> => {
      setMaximized(await appWindow.isMaximized());
    };
    let unlisten: (() => void) | undefined;
    let disposed = false;
    const listen = async (): Promise<void> => {
      await syncMaximized();
      const dispose = await appWindow.onResized(() => {
        void syncMaximized();
      });
      if (disposed) {
        dispose();
      } else {
        unlisten = dispose;
      }
    };
    void listen();
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const appWindow = getCurrentWindow();
  return (
    <div data-no-drag data-slot="windows-caption-controls">
      <button
        aria-label={shellLabel("window.minimizeWin")}
        data-slot="windows-caption-button"
        onClick={() => {
          void appWindow.minimize();
        }}
        type="button"
      >
        <MinimizeIcon />
      </button>
      <button
        aria-label={shellLabel(
          maximized ? "window.restoreWin" : "window.maximizeWin"
        )}
        data-slot="windows-caption-button"
        onClick={() => {
          void appWindow.toggleMaximize();
        }}
        type="button"
      >
        {maximized ? <RestoreIcon /> : <MaximizeIcon />}
      </button>
      <button
        aria-label={shellLabel("window.closeWin")}
        data-kind="close"
        data-slot="windows-caption-button"
        onClick={() => {
          void appWindow.close();
        }}
        type="button"
      >
        <CloseIcon />
      </button>
    </div>
  );
};

/**
 * Windows 11 caption buttons (Minimize, Maximize/Restore, Close) for the
 * borderless window (`decorations: false` in `tauri.windows.conf.json`).
 */
export const WindowsCaptionControls = () =>
  hostPlatform() === "windows" ? <CaptionControls /> : null;
