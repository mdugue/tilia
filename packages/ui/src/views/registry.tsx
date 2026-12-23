import { lazy, Suspense, useEffect, ViewTransition } from "react";
import type { ComponentType } from "react";

import { viewShown } from "../shell/nav";
import { usePreviewFeatures } from "../state/preview-features";
import { formatRoute, isRecordPage, navigate } from "../state/router";
import type { Route, ViewName } from "../state/router";
import { FamiliesView } from "./families";
import { KinshipView } from "./kinship";
import { MediaView } from "./media";
import { MergeView } from "./merge";
import { NumbersView } from "./numbers";
import { OverviewView } from "./overview";
import { PersonView } from "./person";
import { PersonsView } from "./persons";
import { PlacesView } from "./places";
import { PosterView } from "./poster";
import { SanityView } from "./sanity";
import { SettingsView } from "./settings";
import { SourcesView } from "./sources";
import { TreeView } from "./tree";

// Only Urahn Atelier shows it (ADR 019), so Urahn does not load it.
const LeadsPage = lazy(async () => await import("./leads"));
const LeadsView = () => (
  <Suspense fallback={null}>
    <LeadsPage />
  </Suspense>
);

/** Every view reads its parameters from `useRoute()`; none takes props. */
const VIEWS: Record<ViewName, ComponentType> = {
  families: FamiliesView,
  kinship: KinshipView,
  leads: LeadsView,
  media: MediaView,
  merge: MergeView,
  numbers: NumbersView,
  overview: OverviewView,
  person: PersonView,
  persons: PersonsView,
  places: PlacesView,
  poster: PosterView,
  sanity: SanityView,
  settings: SettingsView,
  sources: SourcesView,
  tree: TreeView,
};

/**
 * A page that is replaced as a whole gets a new key and so leaves and
 * enters: every register and every record. Reading a record and editing
 * it are two states of one page, so both share a key and the page stays
 * where it is. The tree and the kinship calculator only re-centre and
 * stay mounted.
 */
const pageKey = (route: Route): string =>
  isRecordPage(route) ? formatRoute({ ...route, edit: undefined }) : route.view;

const PAGE_MOVES = {
  default: "none",
  "nav-back": "page-back",
  "nav-forward": "page-forward",
  "nav-lateral": "page-lateral",
} as const;

/*
 * A record that opens out of the place it was pressed in, or closes back
 * into it (`Morph`): the record's page is the surface that grows, and the
 * other page holds still under it.
 */
const PAGE_ENTERS = {
  ...PAGE_MOVES,
  "record-close": "record-under",
  "record-open": "none",
} as const;

const PAGE_EXITS = {
  ...PAGE_MOVES,
  // Without its surface (the place is gone), the whole page is in this one.
  "record-close": "record-leave",
  "record-open": "record-under",
} as const;

/**
 * A view behind a preview switch that is off (D-91) leads to the overview,
 * also from a link or Back, as if it were not there.
 */
const useViewShown = (view: ViewName): boolean => {
  usePreviewFeatures();
  const shown = viewShown(view);
  useEffect(() => {
    if (!shown) {
      navigate({ view: "overview" }, { replace: true });
    }
  }, [shown]);
  return shown;
};

export const ViewOutlet = ({ route }: { route: Route }) => {
  const View = VIEWS[route.view];
  if (!useViewShown(route.view)) {
    return null;
  }
  return (
    <ViewTransition
      default="none"
      enter={PAGE_ENTERS}
      exit={PAGE_EXITS}
      key={pageKey(route)}
    >
      <div className="h-full" data-slot="page-outlet">
        <View />
      </div>
    </ViewTransition>
  );
};
