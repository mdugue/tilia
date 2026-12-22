import { create } from "zustand";

import { getNativeBridge } from "../shell/native-bridge";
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
}

export const useFullView = create<FullView>(() => ({ on: false, place: null }));

/**
 * What an address shows that can fill the screen. Two addresses of the same
 * place keep the full view: another person's tree, another kind of tree,
 * the next picture. A tree that is edited has its way to save in the header,
 * and a record its fields beside the picture, so editing ends it.
 */
export const fullViewPlace = (route: Route): string | null => {
  if (route.view === "tree") {
    return route.edit ? null : "tree";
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

/** Whether the screen was filled for the view, and is to be given back. */
let filled = false;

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
  filled = false;
  const { fillScreen: native } = getNativeBridge();
  if (native) {
    await native(false);
  } else if (document.fullscreenElement) {
    await document.exitFullscreen();
  }
};

const show = (on: boolean): void => {
  useFullView.setState({ on });
  document.documentElement.toggleAttribute("data-full-view", on);
};

const enterFullView = async (): Promise<void> => {
  show(true);
  try {
    filled = await fillScreen();
    if (filled && !useFullView.getState().on) {
      // Left again before the screen was filled.
      await giveBackScreen();
    }
  } catch {
    // Refused: the picture has the whole window all the same.
  }
};

export const leaveFullView = (): void => {
  if (!useFullView.getState().on) {
    return;
  }
  show(false);
  if (filled) {
    void giveBackScreen();
  }
};

export const toggleFullView = (): void => {
  const { on, place } = useFullView.getState();
  if (on) {
    leaveFullView();
  } else if (place !== null) {
    void enterFullView();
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

const onFullscreenChange = (): void => {
  if (filled && !document.fullscreenElement) {
    filled = false;
    leaveFullView();
  }
};

/** Leaves the view when the browser gave the screen back (Escape there). */
export const watchFullScreen = (): (() => void) => {
  document.addEventListener("fullscreenchange", onFullscreenChange);
  return () => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
  };
};
