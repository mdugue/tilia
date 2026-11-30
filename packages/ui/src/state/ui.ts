import { create } from "zustand";

import { navigate } from "./router";
import { welcomePreference } from "./settings";

/** What a newly created person should be connected to. */
export type NewPersonLink =
  | { kind: "none" }
  | { kind: "child-of-family"; familyId: string }
  | { kind: "child-of-person"; parentId: string }
  | { kind: "parent-of"; childId: string }
  | { kind: "partner-of"; personId: string }
  /** Fills the free partner slot of an existing family. */
  | { kind: "partner-in-family"; familyId: string };

interface UiState {
  paletteOpen: boolean;
  transferOpen: boolean;
  /** At the start: open unless switched off (see `welcomePreference`). */
  welcomeOpen: boolean;
  /** What the person being created on `#/person/new/edit` connects to. */
  newPerson: NewPersonLink | null;
}

/** App-wide dialog state and hand-overs, so any view can trigger them. */
export const useUi = create<UiState>(() => ({
  newPerson: null,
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

/** Opens the editor for a new person, optionally linked to the tree. */
export const openNewPerson = (link?: NewPersonLink): void => {
  useUi.setState({ newPerson: link ?? { kind: "none" } });
  navigate({ edit: true, id: "new", view: "person" });
};

export const closeNewPerson = (): void => {
  useUi.setState({ newPerson: null });
};
