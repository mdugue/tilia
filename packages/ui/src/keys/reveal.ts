import { isApple } from "@ui-sdk/core/renderer";
import { useEffect } from "react";

/*
 * Holding Cmd (Mac) or Ctrl alone for a moment shows every control's keys
 * beside it, as small labels (`data-keys` in `styles.css`). Letting go,
 * pressing another key, a click or leaving the window hides them again.
 *
 * The one key listener outside ui-sdk's registry: it runs nothing, it only
 * watches a modifier that the registry, which hears key presses, cannot.
 */

const HOLD_MS = 450;

/** Shows the keys while Cmd/Ctrl is held; mounted once in the shell. */
export const useRevealKeys = (): void => {
  useEffect(() => {
    const root = document.documentElement;
    const modifier = isApple() ? "Meta" : "Control";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      clearTimeout(timer);
      delete root.dataset.revealKeys;
    };
    const down = (event: KeyboardEvent) => {
      if (event.key !== modifier) {
        hide();
        return;
      }
      if (!event.repeat) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          root.dataset.revealKeys = "";
        }, HOLD_MS);
      }
    };
    const options = { capture: true };
    globalThis.addEventListener("keydown", down, options);
    globalThis.addEventListener("keyup", hide, options);
    globalThis.addEventListener("pointerdown", hide, options);
    globalThis.addEventListener("blur", hide);
    return () => {
      hide();
      globalThis.removeEventListener("keydown", down, options);
      globalThis.removeEventListener("keyup", hide, options);
      globalThis.removeEventListener("pointerdown", hide, options);
      globalThis.removeEventListener("blur", hide);
    };
  }, []);
};
