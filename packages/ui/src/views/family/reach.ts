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
  if (route.view !== "family") {
    return;
  }
  if (form !== "all") {
    navigate(throughLens(route, form, rootId));
    return;
  }
  const id = route.id ?? rootId ?? undefined;
  navigate({
    // Without a person the tree is that of everybody already.
    all: id ? true : undefined,
    id,
    mode: "graph",
    view: "family",
    year: route.year,
  });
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
