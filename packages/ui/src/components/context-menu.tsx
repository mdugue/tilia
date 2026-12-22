import {
  createMenuController,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
} from "@ui-sdk/react/menu";
import { SquareArrowOutUpRightIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { MouseEvent } from "react";

import { i18n } from "../i18n";
import type { CommandId } from "../keys/catalog";
import { getNativeBridge } from "../shell/native-bridge";
import type { NativeMenuEntry } from "../shell/native-bridge";
import { HASH_LINK } from "./edit-guards";

/**
 * One entry of a context menu, as plain data: a native shell shows it in a
 * system menu, the browser in the one ui-sdk menu below.
 */
export interface MenuAction {
  id: string;
  label: string;
  icon?: LucideIcon;
  run: () => void;
  disabled?: boolean;
  /** Shown in the warning colour and set apart from the rest. */
  destructive?: boolean;
  /** Starts a new group: a line is drawn above it. */
  separated?: boolean;
  /** Its keys in the catalog, where a button shows the action. */
  command?: CommandId;
}

const contextMenu = createMenuController<readonly MenuAction[]>();

const startsGroup = (action: MenuAction, index: number): boolean =>
  index > 0 && (action.destructive === true || action.separated === true);

/** The same entries for a system menu, with the lines between groups. */
export const toNativeEntries = (
  actions: readonly MenuAction[]
): NativeMenuEntry[] =>
  actions.flatMap((action, index): NativeMenuEntry[] => {
    const entry: NativeMenuEntry = {
      disabled: action.disabled,
      id: action.id,
      label: action.label,
      run: action.run,
      type: "item",
    };
    return startsGroup(action, index)
      ? [{ type: "separator" }, entry]
      : [entry];
  });

/** Where the menu opens: at the pointer, or below the element for the keyboard. */
const menuPoint = (event: MouseEvent): { x: number; y: number } => {
  if (event.clientX !== 0 || event.clientY !== 0) {
    return { x: event.clientX, y: event.clientY };
  }
  const box = event.currentTarget.getBoundingClientRect();
  return { x: box.left, y: box.bottom };
};

/**
 * The address of the link the menu was opened on. The keyboard opens it on
 * the row of a table, which holds its links instead of standing in one.
 */
const linkUnder = ({ target }: MouseEvent): string | null => {
  if (!(target instanceof Element)) {
    return null;
  }
  const link =
    target.closest(HASH_LINK) ?? target.closest("tr")?.querySelector(HASH_LINK);
  return link?.getAttribute("href") ?? null;
};

/**
 * Our menu takes the place of the browser's, so on a link it offers the
 * new tab the browser's would have. A native shell has no tabs.
 */
const withNewTab = (
  actions: readonly MenuAction[],
  href: string | null
): readonly MenuAction[] => {
  const [first, ...rest] = actions;
  if (href === null || first === undefined) {
    return actions;
  }
  return [
    first,
    {
      icon: SquareArrowOutUpRightIcon,
      id: "new-tab",
      label: i18n.t("common:actions.newTab"),
      run: () => {
        globalThis.open(href, "_blank", "noopener");
      },
    },
    ...rest,
  ];
};

/**
 * Opens a context menu with `actions` for an `onContextMenu` event: a
 * system menu in a native shell, the shared ui-sdk menu in the browser.
 * Without actions the browser's own menu stays.
 */
export const openContextMenu = (
  actions: readonly MenuAction[],
  event: MouseEvent
): void => {
  if (actions.length === 0) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const at = menuPoint(event);
  const native = getNativeBridge().contextMenu;
  if (native) {
    native(toNativeEntries(actions), at);
    return;
  }
  void contextMenu.open({
    anchor: at,
    payload: withNewTab(actions, linkUnder(event)),
  });
};

const ContextMenuItems = ({ actions }: { actions: readonly MenuAction[] }) =>
  actions.flatMap((action, index) => {
    const tone = action.destructive ? "text-destructive" : undefined;
    return [
      startsGroup(action, index) ? (
        <MenuSeparator key={`${action.id}-separator`} />
      ) : null,
      <MenuItem
        disabled={action.disabled}
        key={action.id}
        onSelect={() => {
          action.run();
        }}
        value={action.id}
      >
        {action.icon ? (
          <action.icon aria-hidden="true" className={tone} />
        ) : null}
        <span className={tone}>{action.label}</span>
      </MenuItem>,
    ];
  });

/** The one context menu of the app. Mounted once in the project shell. */
export const ContextMenu = () => (
  <Menu controller={contextMenu}>
    <MenuContent<readonly MenuAction[]>>
      {(state) =>
        state.payload ? <ContextMenuItems actions={state.payload} /> : null
      }
    </MenuContent>
  </Menu>
);
