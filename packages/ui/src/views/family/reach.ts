import {
  currentRoute,
  mainLensOf,
  lastTreeForm,
  lensOf,
  navigate,
  throughLens,
} from "../../state/router";
import type { MAIN_LENSES, TreeForm } from "../../state/router";

/** The tree in another form: of everybody, or drawn around the person. */
export const showTreeForm = (form: TreeForm, rootId: string | null): void => {
  const route = currentRoute();
  if (route.view === "family") {
    navigate(throughLens(route, form, rootId));
  }
};

/** One of the four ways to look at the family; the tree as it was last seen. */
export const showMainLens = (
  lens: (typeof MAIN_LENSES)[number],
  rootId: string | null
): void => {
  const route = currentRoute();
  const current = lensOf(route);
  if (
    route.view !== "family" ||
    (current !== null && mainLensOf(current) === lens)
  ) {
    return;
  }
  if (lens === "graph") {
    showTreeForm(rootId ? lastTreeForm() : "all", rootId);
  } else {
    navigate(throughLens(route, lens, rootId));
  }
};
