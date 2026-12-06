import { create } from "zustand";

import { navigate } from "./router";
import { welcomePreference } from "./settings";

interface UiState {
  paletteOpen: boolean;
  exportOpen: boolean;
  /** Open at the very first start (see `welcomePreference`). */
  welcomeOpen: boolean;
}

/** App-wide dialog state and hand-overs, so any view can trigger them. */
export const useUi = create<UiState>(() => ({
  paletteOpen: false,
  exportOpen: false,
  welcomeOpen: welcomePreference.get().value === "first",
}));

export const openPalette = (open = true): void => {
  useUi.setState({ paletteOpen: open });
};

export const openExport = (open = true): void => {
  useUi.setState({ exportOpen: open });
};

export const openWelcome = (): void => {
  useUi.setState({ welcomeOpen: true });
};

/** Closes the welcome dialog; it does not open by itself again. */
export const closeWelcome = (): void => {
  welcomePreference.set("seen");
  useUi.setState({ welcomeOpen: false });
};

/** Opens the page on which a new person is entered. */
export const openNewPerson = (): void => {
  navigate({ edit: true, id: "new", view: "person" });
};
