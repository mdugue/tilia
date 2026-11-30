import {
  BookOpenTextIcon,
  CircleCheckBigIcon,
  FanIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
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
      { icon: NetworkIcon, primary: true, view: "graph" },
      { icon: FanIcon, view: "fan" },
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
      { icon: ListChecksIcon, view: "tasks" },
    ],
    key: "groupRegisters",
  },
  {
    items: [
      { icon: SplitIcon, view: "kinship" },
      { icon: CircleCheckBigIcon, view: "sanity" },
      { icon: SettingsIcon, view: "settings" },
    ],
    key: "groupTools",
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
