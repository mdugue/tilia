import { create } from "zustand";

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
  /** `null` = closed. */
  newPerson: NewPersonLink | null;
}

/** Open state of the app-wide dialogs, so any view can trigger them. */
export const useUi = create<UiState>(() => ({
  newPerson: null,
  paletteOpen: false,
  transferOpen: false,
}));

export const openPalette = (open = true): void => {
  useUi.setState({ paletteOpen: open });
};

export const openTransfer = (open = true): void => {
  useUi.setState({ transferOpen: open });
};

export const openNewPerson = (link?: NewPersonLink): void => {
  useUi.setState({ newPerson: link ?? { kind: "none" } });
};

export const closeNewPerson = (): void => {
  useUi.setState({ newPerson: null });
};
