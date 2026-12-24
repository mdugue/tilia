import { currentRoute, navigate } from "../../state/router";

/** Into the tree of everybody, or back to the one around the person. */
export const showAll = (all: boolean, rootId: string | null): void => {
  const route = currentRoute();
  if (route.view === "family") {
    navigate({
      all: all || undefined,
      id: route.id ?? rootId ?? undefined,
      mode: "graph",
      view: "family",
      year: route.year,
    });
  }
};
