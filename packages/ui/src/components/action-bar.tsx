import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import { EllipsisIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { useIsMobile } from "../lib/use-media-query";

/**
 * One thing the user can do on a page. Pages describe their actions as
 * data; the bar decides how to show them:
 * - `primary`: the one obvious next step, a filled button;
 * - `secondary`: always visible, icon + label (icon only on narrow screens);
 * - `overflow`: rare or consequential, behind the "more" menu.
 */
export interface PageAction {
  id: string;
  label: string;
  icon: LucideIcon;
  priority: "primary" | "secondary" | "overflow";
  run: () => void;
  disabled?: boolean;
  /** Destructive actions sit last in the menu, set apart and in red. */
  destructive?: boolean;
  /** For `aria-keyshortcuts`, e.g. "E". */
  shortcut?: string;
  /** A secondary action that never shows its label, e.g. a pager arrow. */
  compact?: boolean;
}

interface ActionBarProps {
  /** Accessible name of the toolbar, e.g. the page title. */
  label: string;
  actions: readonly PageAction[];
}

const OverflowMenu = ({ actions }: { actions: readonly PageAction[] }) => {
  const { t } = useTranslation();
  const regular = actions.filter((action) => !action.destructive);
  const destructive = actions.filter((action) => action.destructive);
  return (
    <Menu>
      <MenuTrigger
        render={
          <ToolbarButton aria-label={t("actions.more")} data-variant="ghost" />
        }
      >
        <EllipsisIcon aria-hidden="true" />
      </MenuTrigger>
      <MenuContent>
        {regular.map((action) => (
          <MenuItem
            disabled={action.disabled}
            key={action.id}
            onSelect={() => {
              action.run();
            }}
            value={action.id}
          >
            <action.icon aria-hidden="true" />
            {action.label}
          </MenuItem>
        ))}
        {regular.length > 0 && destructive.length > 0 ? (
          <MenuSeparator />
        ) : null}
        {destructive.map((action) => (
          <MenuItem
            disabled={action.disabled}
            key={action.id}
            onSelect={() => {
              action.run();
            }}
            value={action.id}
          >
            <action.icon aria-hidden="true" className="text-destructive" />
            <span className="text-destructive">{action.label}</span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
};

/**
 * The action area of a page header: one tab stop, arrow keys between the
 * buttons (ui-sdk Toolbar), visible secondary actions, primary action last
 * (closest to the window edge), the rest in an overflow menu.
 */
export const ActionBar = ({ label, actions }: ActionBarProps) => {
  const isMobile = useIsMobile();
  // Paging is a desktop comfort; a phone header needs the room. Left out
  // instead of hidden, so the toolbar's one tab stop never sits on a button
  // that is not there.
  const secondary = actions.filter(
    (action) => action.priority === "secondary" && !(action.compact && isMobile)
  );
  const primary = actions.filter((action) => action.priority === "primary");
  const overflow = actions.filter((action) => action.priority === "overflow");
  return (
    <Toolbar aria-label={label} className="flex items-center gap-1.5">
      {secondary.map((action) => (
        <ToolbarButton
          aria-keyshortcuts={action.shortcut}
          aria-label={action.label}
          data-variant="ghost"
          disabled={action.disabled}
          key={action.id}
          title={action.compact ? action.label : undefined}
          onClick={() => {
            action.run();
          }}
        >
          <action.icon aria-hidden="true" />
          {action.compact ? null : (
            <span className="hidden lg:inline">{action.label}</span>
          )}
        </ToolbarButton>
      ))}
      {overflow.length > 0 ? <OverflowMenu actions={overflow} /> : null}
      {primary.length > 0 && secondary.length + overflow.length > 0 ? (
        <ToolbarSeparator className="mx-1 h-5" />
      ) : null}
      {primary.map((action) => (
        <ToolbarButton
          aria-keyshortcuts={action.shortcut}
          data-variant="solid"
          disabled={action.disabled}
          key={action.id}
          onClick={() => {
            action.run();
          }}
        >
          <action.icon aria-hidden="true" />
          {action.label}
        </ToolbarButton>
      ))}
    </Toolbar>
  );
};
