import { ViewTransition } from "react";
import type { ComponentType } from "react";

import { isEditRoute } from "../state/router";
import type { Route, ViewName } from "../state/router";
import { FamiliesView } from "./families";
import { KinshipView } from "./kinship";
import { MediaView } from "./media";
import { OverviewView } from "./overview";
import { PersonView } from "./person";
import { PersonsView } from "./persons";
import { PlacesView } from "./places";
import { SanityView } from "./sanity";
import { SettingsView } from "./settings";
import { SourcesView } from "./sources";
import { TreeView } from "./tree";

/** Every view reads its parameters from `useRoute()`; none takes props. */
const VIEWS: Record<ViewName, ComponentType> = {
  families: FamiliesView,
  kinship: KinshipView,
  media: MediaView,
  overview: OverviewView,
  person: PersonView,
  persons: PersonsView,
  places: PlacesView,
  sanity: SanityView,
  settings: SettingsView,
  sources: SourcesView,
  tree: TreeView,
};

/**
 * A page that is replaced as a whole gets a new key and so leaves and
 * enters: every register, record and edit page. The tree and the kinship
 * calculator only re-centre and stay mounted.
 */
const pageKey = (route: Route): string => {
  if (route.view === "tree" || route.view === "kinship") {
    return route.view;
  }
  if ("id" in route && route.id) {
    return `${route.view}/${route.id}${isEditRoute(route) ? "/edit" : ""}`;
  }
  return route.view;
};

const PAGE_CLASSES = {
  default: "none",
  "nav-back": "page-back",
  "nav-forward": "page-forward",
  "nav-lateral": "page-lateral",
} as const;

export const ViewOutlet = ({ route }: { route: Route }) => {
  const View = VIEWS[route.view];
  return (
    <ViewTransition
      default="none"
      enter={PAGE_CLASSES}
      exit={PAGE_CLASSES}
      key={pageKey(route)}
    >
      <div className="h-full" data-slot="page-outlet">
        <View />
      </div>
    </ViewTransition>
  );
};
