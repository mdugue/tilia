import { create } from "zustand";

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

export const openPalette = (open = true): void => {
  useUi.setState({ paletteOpen: open });
};

/** Opens the page on which a new person is entered. */
export const openNewPerson = (): void => {
  navigate({ edit: true, id: "new", view: "person" });
};
