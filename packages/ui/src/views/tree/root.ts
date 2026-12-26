import { UserRoundPlusIcon } from "lucide-react";
import { useCallback, useEffect } from "react";
import type { MouseEvent } from "react";

import type { MenuAction } from "../../components/context-menu";
import { hashLinkOf } from "../../components/edit-guards";
import {
  markMorphOn,
  openPerson,
  TREE_PANEL_SLOT,
  TREE_ROOT_SLOT,
} from "../../components/morph";
import { i18n } from "../../i18n";
import { delay } from "../../lib/delay";
import { setTreeRoot, useApp, useSnapshot } from "../../state/app";
import {
  currentRoute,
  formatRoute,
  isEditableLens,
  isEditRoute,
  isTreeEdit,
  lastingLook,
  navigate,
  needsPerson,
  parseRoute,
  pictureOf,
  readdress,
  lensOf,
  throughLens,
  useRoute,
} from "../../state/router";
import type { Lens, Route } from "../../state/router";
import { openNewPerson } from "../../state/ui";

/**
 * "Baum bearbeiten": the tree page with its empty places. Like the edit
 * page of a record it has an address of its own; outside it nothing on
 * the tree page changes data (`edit.tsx`).
 */
export const useTreeEditing = (): boolean => isTreeEdit(useRoute());

/** The kind of tree shown. */
export const useLens = (): Lens => lensOf(useRoute()) ?? "graph";

/** Who the address and the choice made before name, as far as they exist. */
const useNamedPersons = () => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const stored = useApp((state) => state.treeRootId);
  const known = (id: string | null | undefined): string | null =>
    id && snapshot.persons.has(id) ? id : null;
  const lens = lensOf(route);
  return {
    chosenId: known(stored),
    inPicture:
      route.view === "family" && route.mode !== undefined && lens !== "list",
    lens,
    linkedId: known(route.view === "family" ? route.id : undefined),
    route,
    stored,
  };
};

/**
 * The person chosen in "Familie", or `null` for everybody (ADR 020): the one
 * the address of a picture names. A list has nobody in its address and marks
 * whoever was chosen last, and so does every page outside. Nobody is ever
 * put in the centre who was not chosen.
 */
export const useTreeRootId = (): string | null => {
  const { chosenId, inPicture, linkedId } = useNamedPersons();
  return inPicture ? linkedId : (linkedId ?? chosenId);
};

/** Keeps the choice and the address in step, once for the whole page. */
export const useFamilyAddress = (): void => {
  const { chosenId, inPicture, lens, linkedId, route, stored } =
    useNamedPersons();
  useEffect(() => {
    if (inPicture && linkedId !== stored) {
      setTreeRoot(linkedId);
    }
  }, [inPicture, linkedId, stored]);
  // `#/family` gets the lens and the person it opens with, so that Back
  // leads to them again. A person who is gone leaves the address.
  const bare =
    route.view === "family" &&
    (route.mode === undefined || (route.id && linkedId === null))
      ? route
      : null;
  useEffect(() => {
    if (bare && lens) {
      const id = lens === "list" ? null : (linkedId ?? chosenId);
      // Opened anew it shows everybody, not a question for a person.
      const mode = id === null && needsPerson(lens) ? "graph" : lens;
      readdress(bare, { ...bare, id: id ?? undefined, mode });
    }
  }, [bare, lens, linkedId, chosenId]);
};

/**
 * Where a person leads on the tree page: to their own tree, in the same
 * variant and, while the tree is being edited, still with its empty places.
 */
export const useTreeHref = (): ((personId: string) => string) => {
  const mode = useLens();
  const edit = useTreeEditing() || undefined;
  const { all, year } = lastingLook(useRoute());
  return useCallback(
    (personId) =>
      formatRoute({ all, edit, id: personId, mode, view: "family", year }),
    [all, edit, mode, year]
  );
};

/** The way out of the whole family: to the tree around one person. */
export const useTreeAround = (): ((personId: string) => string) => {
  const { year } = lastingLook(useRoute());
  return useCallback(
    (personId) =>
      formatRoute({ id: personId, mode: "graph", view: "family", year }),
    [year]
  );
};

/**
 * Where the person a tree is built around stands as the place their
 * profile opens from: their box in the graph, and in every other
 * picture, which has no boxes, their head in the card beside it.
 */
const treePlace = (route: Route): string =>
  pictureOf(route) === "graph" ? TREE_ROOT_SLOT : TREE_PANEL_SLOT;

/** Opens the profile of the person in the centre out of their place. */
export const openRootPerson = (personId: string): void => {
  openPerson(personId, treePlace(currentRoute()));
};

/** How long a profile waits for the tree it closes into before it goes. */
const PREPARE_MS = 200;

/** The person's graph, laid out ahead of its page; never fails. */
export const prepareTree = async (personId: string): Promise<void> => {
  const { snapshot } = useApp.getState();
  if (!snapshot) {
    return;
  }
  try {
    const { prepareGraph } = await import("../graph/prepare");
    await prepareGraph(snapshot, personId);
  } catch {
    // The tree page works its layout out itself and says what failed.
  }
};

/** How long a profile is looked at before its tree is laid out for it. */
const AHEAD_MS = 400;

/**
 * Lays a person's tree out while their profile is read, so "Im Stammbaum
 * zeigen" finds it ready and the profile can close into its box. The
 * overview does the same for the home person, whose tree is a click away.
 */
export const useTreeAhead = (personId: string | null): void => {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (personId !== null) {
        void prepareTree(personId);
      }
    }, AHEAD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [personId]);
};

/** Goes to the tree as the place the person's profile closes into. */
const closeIntoTree = (tree: Route, personId: string, place: string): void => {
  markMorphOn("persons", personId, place, tree);
  navigate(tree);
};

/**
 * Lays a person's graph out for at most a moment before going there, so it
 * stands with its page (docs/adr/009). False when somebody went elsewhere
 * in the meantime.
 */
const waitForTree = async (personId: string): Promise<boolean> => {
  const from = currentRoute();
  await Promise.race([prepareTree(personId), delay(PREPARE_MS)]);
  return currentRoute() === from;
};

const openTree = async (
  tree: Route,
  personId: string,
  place: string
): Promise<void> => {
  if (await waitForTree(personId)) {
    closeIntoTree(tree, personId, place);
  }
};

type TreeRoute = Extract<Route, { view: "family" }>;

/**
 * Goes into a tree from another page. A family graph is waited for; a
 * chart draws itself at once.
 */
const goToTree = async (tree: TreeRoute): Promise<void> => {
  const graph = lensOf(tree) === "graph";
  const entering = currentRoute().view !== "family" && graph && tree.id;
  if (!entering || (await waitForTree(entering))) {
    navigate(tree);
  }
};

/**
 * The click of a link into a tree (`goToTree`); a link elsewhere, or a
 * click that opens a new tab, is left alone.
 */
export const followTreeLink = (event: MouseEvent<HTMLAnchorElement>): void => {
  const route = parseRoute(hashLinkOf(event.nativeEvent) ?? "");
  if (route.view !== "family") {
    return;
  }
  event.preventDefault();
  void goToTree(route);
};

/** Builds the tree around a person, in the given or the current variant. */
export const showInTree = (personId: string, mode?: Lens): void => {
  const route = currentRoute();
  const look = lastingLook(route);
  const current = route.view === "family" ? route : undefined;
  if (current && !mode && lensOf(current) === "list") {
    // The list has no picture to build anew: it marks and shows the row.
    setTreeRoot(personId);
    return;
  }
  const shown = mode ?? current?.mode;
  const tree: Route = {
    // Asked for by name, the tree is the one around the person.
    all: mode ? undefined : look.all,
    edit: current?.edit,
    id: personId,
    mode: shown,
    view: "family",
    year: look.year,
  };
  const place = treePlace(tree);
  const fromProfile =
    route.view === "person" && route.id === personId && !isEditRoute(route);
  if (!fromProfile) {
    // The tree page remembers its person once it is there (`useTreeRootId`).
    void goToTree(tree);
  } else if (place === TREE_ROOT_SLOT) {
    // The box only exists once the tree is laid out: that comes first.
    void openTree(tree, personId, place);
  } else {
    closeIntoTree(tree, personId, place);
  }
};

/** Back to everybody, through the lens that is looked through. */
export const showEverybody = (): void => {
  const route = currentRoute();
  const lens = lensOf(route);
  if (route.view === "family" && lens && lens !== "list") {
    navigate({
      mode: isEditableLens(lens) ? "graph" : lens,
      view: "family",
      year: route.year,
    });
  } else {
    setTreeRoot(null);
  }
};

/** From a tree around a person out to everybody, among whom they are marked. */
export const showAmongAll = (): void => {
  const route = currentRoute();
  if (route.view === "family" && !isTreeEdit(route)) {
    navigate(throughLens(route, "all", route.id ?? null));
  }
};

/** What the empty tree surface offers besides zooming. */
export const treeSurfaceActions = (): MenuAction[] => [
  {
    icon: UserRoundPlusIcon,
    id: "add-person",
    label: i18n.t("shell:overview.addPerson"),
    run: () => {
      openNewPerson();
    },
  },
];
