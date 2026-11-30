import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import {
  ArrowLeftRightIcon,
  ChevronsUpDownIcon,
  EllipsisIcon,
  LogOutIcon,
  SearchIcon,
  TriangleAlertIcon,
  Undo2Icon,
  UserPlusIcon,
} from "lucide-react";
import { Suspense } from "react";
import type { ReactNode } from "react";

import { NewPersonDialog } from "../components/new-person-dialog";
import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import { useIsMobile } from "../lib/use-media-query";
import { closeProject, projectName, undo, useApp } from "../state/app";
import { navigate, useRoute } from "../state/router";
import type { ViewName } from "../state/router";
import { openNewPerson, openPalette, openTransfer } from "../state/ui";
import { ViewOutlet } from "../views/registry";
import { CommandPalette } from "./command-palette";
import { Logo } from "./logo";
import { NAV_GROUPS, NAV_ITEMS } from "./nav";
import type { NavItem, NavView } from "./nav";
import { ImportReportDialog, TransferDialog } from "./transfer-dialog";

/** The nav entry a route belongs to (a person page sits under "persons"). */
const activeNav = (view: ViewName): NavView =>
  view === "person" ? "persons" : view;

const NavLink = ({
  item,
  active,
  layout,
}: {
  item: NavItem;
  active: boolean;
  layout: "side" | "tab";
}) => {
  const { t } = useTranslation("shell");
  const side =
    "flex w-full items-center gap-2.5 rounded-md no-underline px-2.5 py-1.5 text-left text-sm hover:bg-muted aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium";
  const tab =
    "flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 no-underline py-1.5 text-[0.6875rem] text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-primary";
  return (
    <a
      aria-current={active ? "page" : undefined}
      className={layout === "side" ? side : tab}
      href={`#/${item.view}`}
    >
      <item.icon
        aria-hidden="true"
        className={layout === "side" ? "size-4 shrink-0" : "size-5"}
      />
      <span className="truncate">{t(`nav.${item.view}`)}</span>
    </a>
  );
};

const ProjectMenu = () => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  return (
    <Menu>
      <MenuTrigger
        aria-label={t("project.menu")}
        className="flex h-auto w-full items-center gap-2 px-2 py-1.5 text-left"
        data-variant="ghost"
      >
        <Logo className="size-6 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
        <ChevronsUpDownIcon
          aria-hidden="true"
          className="text-muted-foreground size-3.5 shrink-0"
        />
      </MenuTrigger>
      <MenuContent>
        <MenuItem
          onSelect={() => {
            openTransfer();
          }}
          value="transfer"
        >
          <ArrowLeftRightIcon aria-hidden="true" />
          {t("project.transfer")}
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          onSelect={() => {
            void run(closeProject);
          }}
          value="close"
        >
          <LogOutIcon aria-hidden="true" />
          {t("project.close")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

const SearchButton = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useTranslation("shell");
  return (
    <Button
      aria-keyshortcuts="Meta+K Control+K"
      aria-label={compact ? t("palette.title") : undefined}
      className={
        compact ? "" : "text-muted-foreground w-full justify-start gap-2"
      }
      data-variant={compact ? "ghost" : undefined}
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
      {compact ? null : (
        <>
          <span className="flex-1 text-left">{t("palette.hint")}</span>
          <kbd aria-hidden="true" className="text-xs">
            ⌘K
          </kbd>
        </>
      )}
    </Button>
  );
};

const UndoButton = () => {
  const { t } = useTranslation("shell");
  const depth = useApp((state) => state.undoDepth);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={t("undo.tooltip")}
            data-variant="ghost"
            disabled={depth === 0}
            focusableWhenDisabled
            onClick={async () => {
              await run(undo, { success: t("common:feedback.undone") });
            }}
          >
            <Undo2Icon aria-hidden="true" />
          </Button>
        }
      />
      <TooltipContent>
        {depth === 0 ? t("undo.nothing") : t("undo.tooltip")}
      </TooltipContent>
    </Tooltip>
  );
};

const AddPersonButton = () => {
  const { t } = useTranslation("shell");
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={t("palette.addPerson")}
            data-variant="ghost"
            onClick={() => {
              openNewPerson();
            }}
          >
            <UserPlusIcon aria-hidden="true" />
          </Button>
        }
      />
      <TooltipContent>{t("palette.addPerson")}</TooltipContent>
    </Tooltip>
  );
};

const MemoryWarning = () => {
  const { t } = useTranslation("shell");
  const volatile = useApp(
    (state) =>
      state.platform?.persistence === "memory" &&
      state.project?.ref.location !== "folder"
  );
  return volatile ? (
    <output className="border-border bg-warning-soft text-warning flex items-start gap-2 border-b px-4 py-2 text-xs">
      <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
      {t("project.memoryWarning")}
    </output>
  ) : null;
};

const Sidebar = ({ active }: { active: NavView }) => {
  const { t } = useTranslation("shell");
  return (
    <aside
      className="border-border bg-surface flex w-60 shrink-0 flex-col gap-3 border-e p-2"
      data-drag-region
      data-slot="app-sidebar"
    >
      <ProjectMenu />
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <SearchButton />
        </div>
        <AddPersonButton />
        <UndoButton />
      </div>
      <nav
        aria-label={t("nav.label")}
        className="tilia-scroll flex min-h-0 flex-1 flex-col gap-4"
      >
        {NAV_GROUPS.map((group) => (
          <div className="flex flex-col gap-0.5" key={group.key}>
            <p className="text-muted-foreground px-2.5 pb-1 text-[0.6875rem] font-semibold tracking-wide uppercase">
              {t(`nav.${group.key}`)}
            </p>
            {group.items.map((item) => (
              <NavLink
                active={item.view === active}
                item={item}
                key={item.view}
                layout="side"
              />
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
};

const MobileChrome = ({
  active,
  children,
}: {
  active: NavView;
  children: ReactNode;
}) => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  const primary = NAV_ITEMS.filter((item) => item.primary);
  const secondary = NAV_ITEMS.filter((item) => !item.primary);
  const moreActive = secondary.some((item) => item.view === active);
  return (
    <div className="flex h-full flex-col">
      <header className="border-border bg-surface flex shrink-0 items-center gap-1 border-b px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <Logo className="ms-1 size-6 shrink-0" />
        <span className="min-w-0 flex-1 truncate px-1 font-semibold">
          {name}
        </span>
        <SearchButton compact />
        <AddPersonButton />
        <UndoButton />
      </header>
      <div className="min-h-0 flex-1">{children}</div>
      <nav
        aria-label={t("nav.label")}
        className="border-border bg-surface flex shrink-0 items-stretch border-t pb-[env(safe-area-inset-bottom)]"
      >
        {primary.map((item) => (
          <NavLink
            active={item.view === active}
            item={item}
            key={item.view}
            layout="tab"
          />
        ))}
        <Menu>
          <MenuTrigger
            className={`flex h-auto min-w-0 flex-1 flex-col items-center gap-0.5 rounded-none border-0 px-1 py-1.5 text-[0.6875rem] ${moreActive ? "text-primary font-medium" : "text-muted-foreground"}`}
            data-variant="ghost"
          >
            <EllipsisIcon aria-hidden="true" className="size-5" />
            <span>{t("nav.more")}</span>
          </MenuTrigger>
          <MenuContent>
            {secondary.map((item) => (
              <MenuItem
                key={item.view}
                onSelect={() => {
                  navigate({ view: item.view });
                }}
                value={item.view}
              >
                <item.icon aria-hidden="true" />
                {t(`nav.${item.view}`)}
              </MenuItem>
            ))}
            <MenuSeparator />
            <MenuItem
              onSelect={() => {
                openTransfer();
              }}
              value="transfer"
            >
              <ArrowLeftRightIcon aria-hidden="true" />
              {t("project.transfer")}
            </MenuItem>
            <MenuItem
              onSelect={() => {
                void run(closeProject);
              }}
              value="close"
            >
              <LogOutIcon aria-hidden="true" />
              {t("project.close")}
            </MenuItem>
          </MenuContent>
        </Menu>
      </nav>
    </div>
  );
};

/** Frame around every project view: navigation, search, global dialogs. */
export const ProjectShell = () => {
  const route = useRoute();
  const mobile = useIsMobile();
  const active = activeNav(route.view);
  const outlet = (
    <main className="bg-background flex h-full min-w-0 flex-col">
      <MemoryWarning />
      <div className="min-h-0 flex-1">
        <Suspense fallback={null}>
          <ViewOutlet route={route} />
        </Suspense>
      </div>
    </main>
  );
  return (
    <>
      {mobile ? (
        <MobileChrome active={active}>{outlet}</MobileChrome>
      ) : (
        <div className="flex h-full">
          <Sidebar active={active} />
          <div className="min-w-0 flex-1">{outlet}</div>
        </div>
      )}
      <CommandPalette />
      <TransferDialog />
      <ImportReportDialog />
      <NewPersonDialog />
    </>
  );
};
