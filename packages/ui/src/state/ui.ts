import { create } from "zustand";

import { navigate } from "./router";
import { welcomePreference } from "./settings";

interface UiState {
  paletteOpen: boolean;
  transferOpen: boolean;
  /** At the start: open unless switched off (see `welcomePreference`). */
  welcomeOpen: boolean;
}

/** App-wide dialog state and hand-overs, so any view can trigger them. */
export const useUi = create<UiState>(() => ({
  paletteOpen: false,
  transferOpen: false,
  welcomeOpen: welcomePreference.get().value !== "never",
}));

export const openPalette = (open = true): void => {
  useUi.setState({ paletteOpen: open });
};

export const openTransfer = (open = true): void => {
  useUi.setState({ transferOpen: open });
};

export const openWelcome = (): void => {
  useUi.setState({ welcomeOpen: true });
};

/** Leaves the welcome screen and remembers whether it should come back. */
export const closeWelcome = (showAgain: boolean): void => {
  welcomePreference.set(showAgain ? "always" : "never");
  useUi.setState({ welcomeOpen: false });
};

/** Opens the page on which a new person is entered. */
export const openNewPerson = (): void => {
  navigate({ edit: true, id: "new", view: "person" });
};
