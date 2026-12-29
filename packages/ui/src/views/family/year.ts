import { currentRoute, navigate } from "../../state/router";

/**
 * The year every lens looks at belongs to the address, so a link and Back
 * show the same moment; `null` is all times. Not a step of its own in the
 * history: Back leads to the picture before, not to the year before.
 */
export const setFamilyYear = (year: number | null): void => {
  const route = currentRoute();
  const next = year === null ? undefined : Math.floor(year);
  if (route.view === "family" && route.year !== next) {
    navigate({ ...route, year: next }, { replace: true });
  }
};
