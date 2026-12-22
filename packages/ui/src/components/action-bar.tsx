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
import type { CommandId } from "../keys/catalog";
import { useCommand, usePageAction } from "../keys/commands";
import { KeyTip } from "../keys/key-tip";
import { Keys } from "../keys/keys";
import { useIsMobile } from "../lib/use-media-query";

/**
 * One thing the user can do on a page. Pages describe their actions as
 * data; the bar puts each kind in its place, from left to right:
 * - `pager`: previous and next, two icon buttons that are one control;
 * - `rare`: seldom or consequential. All of them share one place, the
 *   menu behind "…", so every record page has its Delete in the same spot;
 * - `aside`: worth seeing but not the next step (the way to the tree): a
 *   button with icon and label;
 * - `plain`: always visible, quiet (Cancel);
 * - `primary`: the one obvious next step, a filled button at the edge.
 */
export interface PageAction {
  id: string;
  label: string;
  icon: LucideIcon;
  priority: "primary" | "plain" | "aside" | "pager" | "rare";
  run: () => void;
  disabled?: boolean;
  /** Not in the bar for now; its keys still work. */
  hidden?: boolean;
  /** Destructive actions sit last in the menu, set apart and in red. */
  destructive?: boolean;
  /**
   * Its entry in the key catalog: the bar binds the keys, shows them in a
   * tooltip and in its menu, and the palette lists the action with them.
   */
  command?: CommandId;
  /** Checked at each press of the keys, e.g. whether the arrows are free. */
  when?: () => boolean;
}

/**
 * Binds one action's keys while the bar is on the page. Every action counts,
 * also one a phone leaves out of the bar: the keys still work there.
 */
const ActionKeys = ({
  action,
  command,
}: {
  action: PageAction;
  command: CommandId;
}) => {
  useCommand(command, action.run, {
    destructive: action.destructive,
    disabled: action.disabled,
    icon: action.icon,
    label: action.label,
    when: action.when,
  });
  return null;
};

/** An action without keys: the palette offers it all the same. */
const ActionEntry = ({ action }: { action: PageAction }) => {
  usePageAction(action);
  return null;
};

const ActionBinding = ({ action }: { action: PageAction }) =>
  action.command ? (
    <ActionKeys action={action} command={action.command} />
  ) : (
    <ActionEntry action={action} />
  );

interface ActionBarProps {
  /** Accessible name of the toolbar, e.g. the page title. */
  label: string;
  actions: readonly PageAction[];
}

const RareMenu = ({ actions }: { actions: readonly PageAction[] }) => {
  const { t } = useTranslation();
  const regular = actions.filter((action) => !action.destructive);
  const destructive = actions.filter((action) => action.destructive);
  return (
    <Menu>
      <KeyTip command={undefined} iconOnly label={t("actions.more")}>
        <MenuTrigger
          render={
            <ToolbarButton
              aria-label={t("actions.more")}
              data-variant="ghost"
            />
          }
        >
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
      </KeyTip>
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
            <span className="flex-1">{action.label}</span>
            <Keys
              className="text-muted-foreground ms-4"
              command={action.command}
            />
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
            <span className="text-destructive flex-1">{action.label}</span>
            <Keys
              className="text-muted-foreground ms-4"
              command={action.command}
            />
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
};

/** A quiet button that shows its label; on a phone only its icon. */
const QuietButton = ({ action }: { action: PageAction }) => (
  <KeyTip command={action.command} label={action.label}>
    <ToolbarButton
      aria-label={action.label}
      data-tone={action.destructive ? "destructive" : undefined}
      data-variant="ghost"
      disabled={action.disabled}
      onClick={() => {
        action.run();
      }}
    >
      <action.icon aria-hidden="true" className="md:hidden" />
      <span className="max-md:hidden">{action.label}</span>
    </ToolbarButton>
  </KeyTip>
);

/** Previous or next: an icon, named by its tooltip. */
const PagerButton = ({ action }: { action: PageAction }) => (
  <KeyTip command={action.command} iconOnly label={action.label}>
    <ToolbarButton
      aria-label={action.label}
      data-variant="ghost"
      disabled={action.disabled}
      onClick={() => {
        action.run();
      }}
    >
      <action.icon aria-hidden="true" />
    </ToolbarButton>
  </KeyTip>
);

const AsideButton = ({ action }: { action: PageAction }) => (
  <KeyTip command={action.command} label={action.label}>
    <ToolbarButton
      aria-label={action.label}
      disabled={action.disabled}
      onClick={() => {
        action.run();
      }}
    >
      <action.icon aria-hidden="true" />
      <span className="max-md:hidden">{action.label}</span>
    </ToolbarButton>
  </KeyTip>
);

const PrimaryButton = ({ action }: { action: PageAction }) => (
  <KeyTip command={action.command} label={action.label}>
    <ToolbarButton
      data-variant="solid"
      disabled={action.disabled}
      onClick={() => {
        action.run();
      }}
    >
      <action.icon aria-hidden="true" />
      {action.label}
    </ToolbarButton>
  </KeyTip>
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
  const aside = actions.filter((action) => action.priority === "aside");
  const plain = actions.filter(
    (action) => action.priority === "plain" && !action.hidden
  );
  const primary = actions.filter((action) => action.priority === "primary");
  return (
    <div data-slot="action-bar">
      <Toolbar aria-label={label}>
        {pager.length > 0 ? (
          <span data-slot="button-group">
            {pager.map((action) => (
              <PagerButton action={action} key={action.id} />
            ))}
          </span>
        ) : null}
        {rare.length > 0 ? <RareMenu actions={rare} /> : null}
        {aside.map((action) => (
          <AsideButton action={action} key={action.id} />
        ))}
        {plain.map((action) => (
          <QuietButton action={action} key={action.id} />
        ))}
        {primary.map((action) => (
          <PrimaryButton action={action} key={action.id} />
        ))}
      </Toolbar>
      {actions.map((action) => (
        <ActionBinding action={action} key={action.id} />
      ))}
    </div>
  );
};
