import {
  BookOpenTextIcon,
  FrameIcon,
  ChartColumnIcon,
  CircleCheckBigIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  NetworkIcon,
  SettingsIcon,
  SplitIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { addedPage } from "../state/extension";
import {
  previewFeatureOn,
  usePreviewFeatures,
} from "../state/preview-features";
import type { PreviewFeature } from "../state/preview-features";
import type { Route, ViewName } from "../state/router";

export type NavView = Exclude<ViewName, "person" | "extra">;

export interface NavItem {
  view: NavView;
  icon: LucideIcon;
  /** Shown only while this preview feature is switched on. */
  preview?: PreviewFeature;
}

export const NAV_GROUPS: {
  key: "groupTree" | "groupRegisters" | "groupTools";
  items: NavItem[];
}[] = [
  {
    items: [
      { icon: LayoutDashboardIcon, view: "overview" },
      { icon: NetworkIcon, view: "tree" },
    ],
    key: "groupTree",
  },
  {
    items: [
      { icon: UsersIcon, view: "persons" },
      { icon: UsersRoundIcon, view: "families" },
      { icon: MapPinIcon, view: "places" },
      { icon: BookOpenTextIcon, view: "sources" },
      { icon: ImagesIcon, view: "media" },
    ],
    key: "groupRegisters",
  },
  {
    items: [
      { icon: SplitIcon, view: "kinship" },
      { icon: ChartColumnIcon, view: "numbers" },
      { icon: CircleCheckBigIcon, view: "sanity" },
      { icon: FrameIcon, view: "poster" },
    ],
    key: "groupTools",
  },
];

/** Sits at the foot of the sidebar, apart from the project's content. */
export const SETTINGS_ITEM: NavItem = { icon: SettingsIcon, view: "settings" };

export const NAV_ITEMS: NavItem[] = [
  ...NAV_GROUPS.flatMap((group) => group.items),
  SETTINGS_ITEM,
];

/** Whether a section shows now: always, or while its preview feature is on. */
export const navItemShown = (item: NavItem): boolean =>
  item.preview === undefined || previewFeatureOn(item.preview);

/**
 * Whether a place may be shown now: a page of an extension where there is
 * one, a view outside the sidebar always.
 */
export const routeShown = (route: Route): boolean => {
  if (route.view === "extra") {
    return addedPage(route.page) !== undefined;
  }
  const item = NAV_ITEMS.find((candidate) => candidate.view === route.view);
  return item === undefined || navItemShown(item);
};

/** The sections that show now, in the order of the sidebar. */
export const shownViews = (): NavView[] =>
  NAV_ITEMS.filter(navItemShown).map((item) => item.view);

/** Of `items`, those that show now; renders anew when a switch changes. */
export const useShownNavItems = (items: readonly NavItem[]): NavItem[] => {
  usePreviewFeatures();
  return items.filter(navItemShown);
};
