import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import { EllipsisIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { useIsMobile } from "../lib/use-media-query";

/**
 * One thing the user can do on a page. Pages describe their actions as
 * data; the bar puts each kind in its place, from left to right:
 * - `pager`: previous and next, two icon buttons that are one control;
 * - `rare`: seldom or consequential. All of them share one place: a menu
 *   from two on, a single one stands there itself as a quiet button;
 * - `plain`: always visible, quiet (Cancel, the way to the tree);
 * - `primary`: the one obvious next step, a filled button at the edge.
 */
export interface PageAction {
  id: string;
  label: string;
  icon: LucideIcon;
  priority: "primary" | "plain" | "pager" | "rare";
  run: () => void;
  disabled?: boolean;
  /** Destructive actions sit last in the menu, set apart and in red. */
  destructive?: boolean;
  /** A quiet button keeps its icon before the label: a way to another view. */
  withIcon?: boolean;
  /** For `aria-keyshortcuts`, e.g. "E". */
  shortcut?: string;
}

interface ActionBarProps {
  /** Accessible name of the toolbar, e.g. the page title. */
  label: string;
  actions: readonly PageAction[];
}

/** From this many rare actions on they move into a menu. */
const MENU_FROM = 2;

const RareMenu = ({ actions }: { actions: readonly PageAction[] }) => {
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

/** A quiet button that shows its label; on a phone only its icon. */
const QuietButton = ({ action }: { action: PageAction }) => (
  <ToolbarButton
    aria-keyshortcuts={action.shortcut}
    aria-label={action.label}
    data-tone={action.destructive ? "destructive" : undefined}
    data-variant={action.withIcon ? undefined : "ghost"}
    disabled={action.disabled}
    onClick={() => {
      action.run();
    }}
  >
    <action.icon
      aria-hidden="true"
      className={action.withIcon ? undefined : "md:hidden"}
    />
    <span className="max-md:hidden">{action.label}</span>
  </ToolbarButton>
);

/**
 * The action area of a page header: one tab stop, arrow keys between the
 * buttons (ui-sdk Toolbar). Nothing frames the bar; what belongs together
 * (the pager) is joined, everything else only stands side by side.
 */
export const ActionBar = ({ label, actions }: ActionBarProps) => {
  const isMobile = useIsMobile();
  // Paging is a desktop comfort; a phone header needs the room. Left out
  // instead of hidden, so the toolbar's one tab stop never sits on a button
  // that is not there.
  const pager = isMobile
    ? []
    : actions.filter((action) => action.priority === "pager");
  const rare = actions.filter((action) => action.priority === "rare");
  const plain = actions.filter((action) => action.priority === "plain");
  const primary = actions.filter((action) => action.priority === "primary");
  return (
    <div data-slot="action-bar">
      <Toolbar aria-label={label}>
        {pager.length > 0 ? (
          <span data-slot="button-group">
            {pager.map((action) => (
              <ToolbarButton
                aria-keyshortcuts={action.shortcut}
                aria-label={action.label}
                data-variant="ghost"
                disabled={action.disabled}
                key={action.id}
                title={action.label}
                onClick={() => {
                  action.run();
                }}
              >
                <action.icon aria-hidden="true" />
              </ToolbarButton>
            ))}
          </span>
        ) : null}
        {rare.length >= MENU_FROM ? (
          <RareMenu actions={rare} />
        ) : (
          rare.map((action) => <QuietButton action={action} key={action.id} />)
        )}
        {plain.map((action) => (
          <QuietButton action={action} key={action.id} />
        ))}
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
    </div>
  );
};
