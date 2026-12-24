import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

import { storedRecord } from "../../lib/stored";
import { currentRoute, isMapPeople, navigate } from "../../state/router";
import type { MapPeople } from "../../state/router";
import { STORAGE_KEYS } from "../../state/storage-keys";

interface MapSettings {
  /** Whose places the map shows. */
  people: MapPeople;
}

const storage = createLocalStorage(STORAGE_KEYS.treeMap);

/** Accepts whatever is in storage and falls back to the default. */
export const parseMapSettings = (
  raw: string | null | undefined
): MapSettings => {
  const { people } = storedRecord(raw);
  return { people: isMapPeople(people) ? people : "kin" };
};

/** Remembered on this device: what a map shows whose address says nothing. */
export const useMapSettings = create<MapSettings>(() =>
  parseMapSettings(storage.get())
);

useMapSettings.subscribe((state) => {
  storage.set(JSON.stringify(state));
});

/** Kept as the setting, and written into the address of this map. */
export const setMapPeople = (people: MapPeople): void => {
  useMapSettings.setState({ people });
  const route = currentRoute();
  if (route.view === "tree") {
    navigate({ ...route, people }, { replace: true });
  }
};

/**
 * The year the map stands still at belongs to its address, so a link and
 * Back show the same moment; `null` is the map of all times.
 */
export const setMapYear = (year: number | null): void => {
  const route = currentRoute();
  const next = year === null ? undefined : Math.floor(year);
  if (route.view === "tree" && route.mode === "map" && route.year !== next) {
    navigate({ ...route, year: next }, { replace: true });
  }
};
