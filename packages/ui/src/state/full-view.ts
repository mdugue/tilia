import { create } from "zustand";

import { getNativeBridge } from "../shell/native-bridge";
import { lensOf } from "./router";
import type { Route } from "./router";

/*
 * The full view ("Vollbild"): the picture of a page (a tree, a poster, a
 * scan, a photo) alone on the screen, still moved, zoomed and pressed as
 * before. The page stays as it is, only what stands around the picture
 * hides (`data-full-view` on `<html>`, styles.css), so nothing is built anew
 * and menus, previews and dialogs open over it as always. Where the browser
 * or the desktop app can fill the screen, they do; an iPhone cannot, there
 * the picture has the whole page.
 */

interface FullView {
  /** The picture the address shows; `null` where there is none. */
  place: string | null;
  on: boolean;
  /**
   * The window is another size for the view, or on its way back: what is laid
   * out by its width stays, so a page and its draft are not built anew.
   */
  held: boolean;
}

export const useFullView = create<FullView>(() => ({
  held: false,
  on: false,
  place: null,
}));

/**
 * What an address shows that can fill the screen. Two addresses of the same
 * place keep the full view: another person's tree, another kind of tree,
 * the next picture. A tree that is edited has its way to save in the header,
 * and a record its fields beside the picture, so editing ends it.
 */
export const fullViewPlace = (route: Route): string | null => {
  if (route.view === "family") {
    // The list is a list: there is no picture to fill the screen with.
    return route.edit || lensOf(route) === "list" ? null : "tree";
  }
  if (route.view === "poster") {
    // The start of "Gestalten" and the register of names are lists.
    const shown = route.kind !== undefined || route.step !== undefined;
    return shown && route.step !== "register" ? "poster" : null;
  }
  if (route.view === "media" && route.id !== undefined) {
    return route.edit ? `media/${route.id}/edit` : "media";
  }
  if (route.view === "sources" && route.id !== undefined) {
    // The next source may have no scan: each is a place of its own.
    return `sources/${route.id}${route.edit ? "/edit" : ""}`;
  }
  return null;
};

/** The window has its old size this long after the screen was given back, in ms. */
const SETTLE_TIME = 300;

/** Whether the screen was filled for the view, and is to be given back. */
let filled = false;
/** What the screen was last set for: the view, or the page around it. */
let screenIsFor = false;
/** The screen is changing now. */
let changing = false;
let settling: ReturnType<typeof setTimeout> | undefined;

const fillScreen = async (): Promise<boolean> => {
  const { fillScreen: native } = getNativeBridge();
  if (native) {
    return await native(true);
  }
  if (!document.fullscreenEnabled || document.fullscreenElement) {
    return false;
  }
  // The whole document, not the picture alone: what opens over it (menus,
  // messages) stands elsewhere in the page.
  await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  return true;
};

const giveBackScreen = async (): Promise<void> => {
  const { fillScreen: native } = getNativeBridge();
  if (native) {
    await native(false);
  } else if (document.fullscreenElement) {
    await document.exitFullscreen();
  }
};

/**
 * Brings the screen to what the view is now, one change after the other:
 * filling it again before it was given back would do nothing.
 */
const matchScreen = async (): Promise<void> => {
  if (changing) {
    return;
  }
  changing = true;
  while (screenIsFor !== useFullView.getState().on) {
    screenIsFor = !screenIsFor;
    try {
      if (screenIsFor) {
        // oxlint-disable-next-line no-await-in-loop -- one after the other is the point
        filled = await fillScreen();
      } else if (filled) {
        filled = false;
        // oxlint-disable-next-line no-await-in-loop -- as above
        await giveBackScreen();
      }
    } catch {
      // Refused: the picture has the whole window all the same.
    }
  }
  changing = false;
  if (!screenIsFor) {
    settling = setTimeout(() => {
      useFullView.setState({ held: false });
    }, SETTLE_TIME);
  }
};

const show = (on: boolean): void => {
  clearTimeout(settling);
  useFullView.setState({ held: true, on });
  document.documentElement.toggleAttribute("data-full-view", on);
  void matchScreen();
};

export const leaveFullView = (): void => {
  if (useFullView.getState().on) {
    show(false);
  }
};

export const toggleFullView = (): void => {
  const { on, place } = useFullView.getState();
  if (on) {
    leaveFullView();
  } else if (place !== null) {
    show(true);
  }
};

/** Follows the address: another place has its page around it again. */
export const followFullView = (route: Route): void => {
  const place = fullViewPlace(route);
  if (place !== useFullView.getState().place) {
    leaveFullView();
    useFullView.setState({ place });
  }
};

/** The system or the browser took the screen back: the view ends with it. */
export const screenTakenBack = (): void => {
  if (filled) {
    filled = false;
    leaveFullView();
  }
};

const onFullscreenChange = (): void => {
  if (!document.fullscreenElement) {
    screenTakenBack();
  }
};

/** Leaves the view when the browser gave the screen back (Escape there). */
export const watchFullScreen = (): (() => void) => {
  document.addEventListener("fullscreenchange", onFullscreenChange);
  return () => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
  };
};
