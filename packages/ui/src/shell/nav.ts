import {
  BookOpenTextIcon,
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

import type { ViewName } from "../state/router";

export type NavView = Exclude<ViewName, "person">;

export interface NavItem {
  view: NavView;
  icon: LucideIcon;
  /** Shown in the phone tab bar. */
  primary?: boolean;
}

export const NAV_GROUPS: {
  key: "groupTree" | "groupRegisters" | "groupTools";
  items: NavItem[];
}[] = [
  {
    items: [
      { icon: LayoutDashboardIcon, primary: true, view: "overview" },
      { icon: NetworkIcon, primary: true, view: "tree" },
    ],
    key: "groupTree",
  },
  {
    items: [
      { icon: UsersIcon, primary: true, view: "persons" },
      { icon: UsersRoundIcon, view: "families" },
      { icon: MapPinIcon, view: "places" },
      { icon: BookOpenTextIcon, primary: true, view: "sources" },
      { icon: ImagesIcon, view: "media" },
    ],
    key: "groupRegisters",
  },
  {
    items: [
      { icon: SplitIcon, view: "kinship" },
      { icon: CircleCheckBigIcon, view: "sanity" },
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
