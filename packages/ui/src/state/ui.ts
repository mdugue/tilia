import { create } from "zustand";

import { sidebarDrawer } from "../shell/sidebar-layout";
import { navigate } from "./router";

interface UiState {
  paletteOpen: boolean;
}

/**
 * The command palette's state, so any view can open it. Other app-wide
 * dialogs have a controller and an `open…()` of their own.
 */
export const useUi = create<UiState>(() => ({
  paletteOpen: false,
}));

/** Opens the palette; like every app-wide dialog it leaves the phone's sidebar sheet behind. */
export const openPalette = (open = true): void => {
  if (open) {
    sidebarDrawer.close();
  }
  useUi.setState({ paletteOpen: open });
};

/** Opens the page on which a new person is entered. */
export const openNewPerson = (): void => {
  navigate({ edit: true, id: "new", view: "person" });
};
