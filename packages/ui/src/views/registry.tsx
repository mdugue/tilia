import { lazy } from "react";
import type { ComponentType, LazyExoticComponent } from "react";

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
import { TasksView } from "./tasks";

type View = ComponentType | LazyExoticComponent<ComponentType>;

// The chart views pull in React Flow, ELK and D3: load them on demand.
const GraphView = lazy(async () => {
  const module = await import("./graph");
  return { default: module.GraphView };
});
const FanView = lazy(async () => {
  const module = await import("./fan");
  return { default: module.FanView };
});

/** Every view reads its parameters from `useRoute()`; none takes props. */
const VIEWS: Record<ViewName, View> = {
  families: FamiliesView,
  fan: FanView,
  graph: GraphView,
  kinship: KinshipView,
  media: MediaView,
  overview: OverviewView,
  person: PersonView,
  persons: PersonsView,
  places: PlacesView,
  sanity: SanityView,
  settings: SettingsView,
  sources: SourcesView,
  tasks: TasksView,
};

export const ViewOutlet = ({ route }: { route: Route }) => {
  const View = VIEWS[route.view];
  return <View />;
};
