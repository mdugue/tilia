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
import { useSyncExternalStore } from "react";

import {
  PREVIEW_FEATURES,
  previewFeatureOn,
  previewSwitch,
} from "../state/preview-features";
import type { PreviewFeature } from "../state/preview-features";
import type { ViewName } from "../state/router";

export type NavView = Exclude<ViewName, "person">;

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
      { icon: FrameIcon, preview: "gestalten", view: "poster" },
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

/** The sections that show now, in the order of the sidebar. */
export const shownViews = (): NavView[] =>
  NAV_ITEMS.filter(navItemShown).map((item) => item.view);

const featuresNow = (): string =>
  PREVIEW_FEATURES.filter(previewFeatureOn).join(" ");

/** Calls `listener` whenever a preview feature is switched. */
export const subscribePreviews = (listener: () => void): (() => void) => {
  const stops = PREVIEW_FEATURES.map((feature) =>
    previewSwitch(feature).subscribe(listener)
  );
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
};

/**
 * `navItemShown`, for a component: it renders anew when a feature is
 * switched, so a section comes and goes with its switch.
 */
export const useNavItemShown = (): ((item: NavItem) => boolean) => {
  useSyncExternalStore(subscribePreviews, featuresNow);
  return navItemShown;
};
