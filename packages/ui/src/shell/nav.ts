import {
  BookHeartIcon,
  BookOpenTextIcon,
  FrameIcon,
  MapIcon,
  MessageCircleQuestionIcon,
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

import type { ViewName } from "../state/router";

export type NavView = Exclude<ViewName, "person" | "workbench">;

export interface NavItem {
  view: NavView;
  icon: LucideIcon;
}

export const NAV_GROUPS: {
  key: "groupTree" | "groupRegisters" | "groupTools";
  items: NavItem[];
}[] = [
  {
    items: [
      { icon: LayoutDashboardIcon, view: "overview" },
      { icon: NetworkIcon, view: "tree" },
      { icon: MapIcon, view: "atlas" },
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
      { icon: BookHeartIcon, view: "book" },
      { icon: FrameIcon, view: "poster" },
      { icon: MessageCircleQuestionIcon, view: "memories" },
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
