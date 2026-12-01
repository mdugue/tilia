import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react/resizable";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  ArrowLeftRightIcon,
  ChevronsUpDownIcon,
  EllipsisIcon,
  HardDriveDownloadIcon,
  LightbulbIcon,
  LogOutIcon,
  PanelLeftIcon,
  SearchIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Suspense, useEffect, ViewTransition } from "react";
import type { ReactNode } from "react";

import { ContextMenu } from "../components/context-menu";
import { PersonCard, personCard } from "../components/person-card";
import { useTranslation } from "../i18n";
import { runBackup, useBackupAge } from "../lib/backup-action";
import { run } from "../lib/run";
import { useIsMobile } from "../lib/use-media-query";
import { closeProject, projectName, useApp } from "../state/app";
import { recordVisit } from "../state/history";
import { navigate, sectionHref, sectionOf, useRoute } from "../state/router";
import type { Route } from "../state/router";
import { useProjectStorage } from "../state/storage";
import { openPalette, openTransfer, openWelcome } from "../state/ui";
import { ViewOutlet } from "../views/registry";
import { ChangeHistory } from "./change-history";
import { CommandPalette } from "./command-palette";
import { Logo } from "./logo";
import { NAV_GROUPS, NAV_ITEMS, SETTINGS_ITEM } from "./nav";
import type { NavItem } from "./nav";
import { ShortcutHelp } from "./shortcut-help";
import { SIDEBAR_PANEL, sidebarLayout, toggleSidebar } from "./sidebar-layout";
import { ImportReportDialog, TransferDialog } from "./transfer-dialog";

const NavLink = ({
  item,
  route,
  layout,
}: {
  item: NavItem;
  route: Route;
  layout: "side" | "tab";
}) => {
  const active = sectionOf(route) === item.view;
  const { t } = useTranslation("shell");
  const side =
    "group relative isolate flex h-7 w-full items-center gap-2.5 rounded-md px-2 text-left text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground pointer-coarse:h-9";
  const tab =
    "flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 no-underline py-1.5 text-[0.6875rem] text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-accent";
  return (
    <a
      aria-current={active ? "page" : undefined}
      className={layout === "side" ? side : tab}
      href={sectionHref(item.view, route)}
    >
      {active && layout === "side" ? (
        <ViewTransition name="nav-indicator" share="indicator">
          <span
            aria-hidden="true"
            className="bg-control-hover absolute inset-0 -z-10 rounded-md"
          />
        </ViewTransition>
      ) : null}
      <item.icon
        aria-hidden="true"
        className={
          layout === "side"
            ? "size-[0.9375rem] shrink-0 stroke-[1.75]"
            : "size-5"
        }
      />
      <span className="truncate">{t(`nav.${item.view}`)}</span>
    </a>
  );
};

/** Project actions, shared by the sidebar menu and the mobile "more" menu. */
const ProjectMenuItems = () => {
  const { t } = useTranslation("shell");
  const backupAge = useBackupAge();
  return (
    <>
      <MenuItem
        className="h-auto py-1.5"
        onSelect={() => {
          void runBackup();
        }}
        value="backup"
      >
        <HardDriveDownloadIcon aria-hidden="true" />
        <span className="flex flex-col leading-tight">
          {t("project.backup")}
          <span className="text-muted-foreground text-xs">
            {backupAge === null
              ? t("project.backupNever")
              : t("project.backupLast", { when: backupAge })}
          </span>
        </span>
      </MenuItem>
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
          openWelcome();
        }}
        value="welcome"
      >
        <LightbulbIcon aria-hidden="true" />
        {t("project.welcome")}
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
    </>
  );
};

const ProjectMenu = () => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  return (
    <Menu>
      <MenuTrigger
        aria-label={t("project.menu")}
        className="text-foreground! flex h-8 w-full items-center gap-2 px-1.5 text-left"
        data-no-drag
        data-variant="ghost"
      >
        <Logo className="size-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-semibold tracking-tight">
          {name}
        </span>
        <ChevronsUpDownIcon
          aria-hidden="true"
          className="text-muted-foreground size-3.5 shrink-0"
        />
      </MenuTrigger>
      <MenuContent align="start">
        <ProjectMenuItems />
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
      className={compact ? "" : "w-full justify-start gap-2 px-2"}
      data-no-drag
      data-variant={compact ? "ghost" : undefined}
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
      {compact ? null : (
        <>
          <span className="text-muted-foreground flex-1 text-left font-normal">
            {t("palette.hint")}
          </span>
          <kbd
            aria-hidden="true"
            className="text-muted-foreground font-sans text-[0.6875rem]"
          >
            ⌘K
          </kbd>
        </>
      )}
    </Button>
  );
};

/**
 * Shown only while nothing survives a reload (memory fallback): says so
 * and offers the one thing that helps, right there.
 */
const MemoryWarning = () => {
  const { t } = useTranslation("shell");
  const storage = useProjectStorage();
  if (storage !== "memory") {
    return null;
  }
  return (
    <output
      className="border-border bg-warning-soft text-warning flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 text-xs"
      data-slot="memory-warning"
    >
      <span className="flex min-w-0 flex-1 basis-60 items-start gap-2">
        <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
        {t("project.memoryWarning")}
      </span>
      <Button onClick={runBackup}>
        <HardDriveDownloadIcon aria-hidden="true" />
        {t("project.backup")}
      </Button>
    </output>
  );
};

/**
 * Quiet reminder for projects kept by the browser: one press saves a
 * project file, a dot marks a project that has none yet.
 */
const BackupButton = () => {
  const { t } = useTranslation("shell");
  const storage = useProjectStorage();
  const backupAge = useBackupAge();
  if (storage === "desktop" || storage === "folder") {
    return null;
  }
  const status =
    backupAge === null
      ? t("project.backupNever")
      : t("project.backupLast", { when: backupAge });
  return (
    <Button
      aria-label={`${t("project.backup")} – ${status}`}
      className="relative"
      data-variant="ghost"
      onClick={runBackup}
      title={`${t("project.backup")} – ${status}`}
    >
      <HardDriveDownloadIcon aria-hidden="true" />
      {backupAge === null ? (
        <span
          aria-hidden="true"
          className="bg-accent absolute end-1 top-1 size-1.5 rounded-full"
        />
      ) : null}
    </Button>
  );
};

const Sidebar = ({ route }: { route: Route }) => {
  const { t } = useTranslation("shell");
  return (
    <aside
      className="flex h-full min-w-0 flex-col gap-3 p-2"
      data-drag-region
      data-slot="app-sidebar"
    >
      <ProjectMenu />
      <SearchButton />
      <nav
        aria-label={t("nav.label")}
        className="tilia-scroll flex min-h-0 flex-1 flex-col gap-4 pt-1"
      >
        {NAV_GROUPS.map((group) => (
          <div className="flex flex-col gap-px" key={group.key}>
            <p className="text-muted-foreground px-2 pb-1 text-[0.6875rem] font-medium tracking-wide uppercase opacity-80">
              {t(`nav.${group.key}`)}
            </p>
            {group.items.map((item) => (
              <NavLink
                item={item}
                key={item.view}
                layout="side"
                route={route}
              />
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-0.5" data-no-drag>
        <div className="min-w-0 flex-1">
          <NavLink item={SETTINGS_ITEM} layout="side" route={route} />
        </div>
        <BackupButton />
        <ChangeHistory />
      </div>
    </aside>
  );
};

/**
 * Navigation beside the page, as in a desktop app: drag the edge for the
 * width, hide it with the shortcut, the menu bar or a double click on the
 * edge. The width is remembered.
 */
const DesktopChrome = ({
  route,
  children,
}: {
  route: Route;
  children: ReactNode;
}) => {
  const { t } = useTranslation("shell");
  useShortcut("mod+b", toggleSidebar, { description: t("sidebar.toggle") });
  return (
    <Resizable
      autoSaveId="tilia.sidebar"
      className="h-full"
      controller={sidebarLayout}
      data-app-frame=""
    >
      <ResizablePanel
        collapsible
        defaultSize="232px"
        id={SIDEBAR_PANEL}
        maxSize="360px"
        minSize="184px"
      >
        <Sidebar route={route} />
      </ResizablePanel>
      <ResizableHandle aria-label={t("sidebar.resize")} />
      <ResizablePanel id="tilia-page">
        <div className="relative h-full min-w-0">
          <Button
            aria-label={t("sidebar.show")}
            data-no-drag
            data-sidebar-reveal=""
            data-variant="ghost"
            onClick={toggleSidebar}
            title={t("sidebar.show")}
          >
            <PanelLeftIcon aria-hidden="true" />
          </Button>
          {children}
        </div>
      </ResizablePanel>
    </Resizable>
  );
};

const MobileChrome = ({
  route,
  children,
}: {
  route: Route;
  children: ReactNode;
}) => {
  const active = sectionOf(route);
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
        <BackupButton />
        <ChangeHistory />
      </header>
      <div className="min-h-0 flex-1">{children}</div>
      <nav
        aria-label={t("nav.label")}
        className="border-border bg-surface flex shrink-0 items-stretch border-t pb-[env(safe-area-inset-bottom)]"
      >
        {primary.map((item) => (
          <NavLink item={item} key={item.view} layout="tab" route={route} />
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
            <ProjectMenuItems />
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
  useEffect(() => {
    recordVisit(route);
    // The link a hover card belongs to is gone after a navigation.
    personCard.close();
  }, [route]);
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
        <MobileChrome route={route}>{outlet}</MobileChrome>
      ) : (
        <DesktopChrome route={route}>{outlet}</DesktopChrome>
      )}
      <CommandPalette />
      <ShortcutHelp />
      <ContextMenu />
      <PersonCard />
      <TransferDialog />
      <ImportReportDialog />
    </>
  );
};
