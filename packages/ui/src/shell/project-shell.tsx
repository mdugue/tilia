import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react/resizable";
import type { ResizableLayoutChangeDetails } from "@ui-sdk/react/resizable";
import type { ProjectRef } from "@urahn/core";
import {
  ArrowLeftRightIcon,
  ChevronsUpDownIcon,
  HardDriveDownloadIcon,
  KeyboardIcon,
  LayersIcon,
  SearchIcon,
  ShareIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from "react";
import type { ReactNode } from "react";

import {
  BackupCard,
  BackupDot,
  useBackupLine,
} from "../components/backup-card";
import { ContextMenu } from "../components/context-menu";
import { PersonCard, personCard } from "../components/person-card";
import { TutorialPlayer } from "../components/tutorials/tutorial-video";
import { useTranslation } from "../i18n";
import { isBound, useCommand, useKeyHint } from "../keys/commands";
import { GO_COMMAND, GoKeys } from "../keys/go-keys";
import { KeyTip } from "../keys/key-tip";
import { Keys } from "../keys/keys";
import { moveRegion, openFocusedMenu } from "../keys/regions";
import { useRevealKeys } from "../keys/reveal";
import { focusSearch } from "../keys/targets";
import { runBackup } from "../lib/backup-action";
import { stepWithKeys } from "../lib/undo-keys";
import { useIsMobile } from "../lib/use-media-query";
import { byRecent, projectName, useApp } from "../state/app";
import type { BackupLevel } from "../state/backup";
import { recordVisit } from "../state/history";
import { useOtherTabs } from "../state/other-tabs";
import { navigate, sectionHref, sectionOf, useRoute } from "../state/router";
import type { Route } from "../state/router";
import { useProjectStorage } from "../state/storage";
import { openExport, openNewPerson, openPalette } from "../state/ui";
import { ViewOutlet } from "../views/registry";
import { BetaText } from "../views/settings-about";
import { ChangeHistory } from "./change-history";
import { CommandPalette } from "./command-palette";
import { ExportDialog } from "./export-dialog";
import { ImportReportDialog } from "./import-report-dialog";
import { Logo } from "./logo";
import { NAV_GROUPS, SETTINGS_ITEM } from "./nav";
import type { NavItem } from "./nav";
import {
  openProjects,
  PROJECT_ICON,
  ProjectsDialog,
  switchTo,
} from "./projects-dialog";
import { openShortcutHelp, ShortcutHelp } from "./shortcut-help";
import {
  SIDEBAR_PANEL,
  sidebarDrawer,
  sidebarLayout,
  slidePanels,
  slideWidth,
  toggleSidebar,
} from "./sidebar-layout";
import { WelcomeDialog } from "./welcome-dialog";

const NavLink = ({ item, route }: { item: NavItem; route: Route }) => {
  const active = sectionOf(route) === item.view;
  const { t } = useTranslation("shell");
  const command = GO_COMMAND.get(item.view);
  const label = t(`nav.${item.view}`);
  return (
    <KeyTip command={command} inline label={label} side="right">
      <a
        aria-current={active ? "page" : undefined}
        // A slot of its own, or KeyTip gives it the trigger's button look.
        data-slot="nav-link"
        className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground relative isolate flex h-7 w-full items-center gap-2.5 rounded-md px-2 text-left no-underline transition-colors aria-[current=page]:font-medium pointer-coarse:h-9"
        href={sectionHref(item.view, route)}
      >
        {active ? (
          <ViewTransition name="nav-indicator" share="indicator">
            <span
              aria-hidden="true"
              className="bg-control-hover absolute inset-0 -z-10 rounded-md"
            />
          </ViewTransition>
        ) : null}
        <item.icon
          aria-hidden="true"
          className="size-[0.9375rem] shrink-0 stroke-[1.75]"
        />
        <span className="flex-1 truncate">{label}</span>
        {/* "G, then P" takes room only while Cmd/Ctrl is held. */}
        <span className="hidden in-[html[data-reveal-keys]]:contents">
          <Keys className="text-muted-foreground" command={command} />
        </span>
      </a>
    </KeyTip>
  );
};

const ProjectIcon = ({ location }: { location: ProjectRef["location"] }) => {
  const Icon = PROJECT_ICON[location];
  return <Icon aria-hidden="true" />;
};

/** How many other projects the project menu offers directly. */
const RECENT_PROJECTS = 4;

/** The projects changed most recently, besides the open one. */
const useOtherProjects = (): ProjectRef[] => {
  const projects = useApp((state) => state.projects);
  const openId = useApp((state) => state.project?.ref.id);
  return useMemo(
    () =>
      projects
        .filter((project) => project.id !== openId)
        .toSorted(byRecent)
        .slice(0, RECENT_PROJECTS),
    [projects, openId]
  );
};

const ProjectMenu = () => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  const others = useOtherProjects();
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
        {others.map((project) => (
          <MenuItem
            key={project.id}
            onSelect={() => {
              void switchTo(project);
            }}
            value={`project:${project.id}`}
          >
            <ProjectIcon location={project.location} />
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
          </MenuItem>
        ))}
        <MenuItem
          onSelect={() => {
            openProjects();
          }}
          value="projects"
        >
          <LayersIcon aria-hidden="true" />
          {t("project.all")}
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          onSelect={() => {
            void runBackup();
          }}
          value="backup"
        >
          <HardDriveDownloadIcon aria-hidden="true" />
          {t("project.backup")}
        </MenuItem>
        <MenuItem
          onSelect={() => {
            openExport();
          }}
          value="export"
        >
          <ShareIcon aria-hidden="true" />
          {t("project.export")}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};

const SearchButton = () => {
  const { t } = useTranslation("shell");
  const hint = useKeyHint("app.palette");
  return (
    <Button
      aria-keyshortcuts={hint.aria}
      className="w-full justify-start gap-2 px-2"
      data-no-drag
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
      <span className="text-muted-foreground flex-1 text-left font-normal">
        {t("palette.hint")}
      </span>
      <Keys className="text-muted-foreground" command="app.palette" />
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

const LINE_CLASS: Record<BackupLevel, string> = {
  calm: "text-muted-foreground",
  due: "text-foreground",
  urgent: "text-warning",
};

/**
 * For projects kept by the browser: how far the project is ahead of its
 * backup, in a line that is quiet until a backup is due. Behind it the
 * card with the one thing to do.
 */
const BackupStatus = () => {
  const name = useApp(projectName);
  // A folder has no line, until it can no longer be written.
  const line = useBackupLine();
  const [open, setOpen] = useState(false);
  if (!line) {
    return null;
  }
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        className={`w-full justify-start gap-2 px-2 text-xs ${LINE_CLASS[line.level]}`}
        data-no-drag
        data-variant="ghost"
      >
        <BackupDot level={line.level} />
        <span className="truncate">{line.label}</span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="flex w-80 flex-col gap-3 p-4"
        side="top"
        sideOffset={8}
      >
        <PopoverTitle className="font-display text-base font-semibold">
          {name}
        </PopoverTitle>
        <BackupCard
          onLeave={() => {
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};

/**
 * While other tabs have the project open: a quiet line that says so, whose
 * sign lights up when one of them stored a change. Behind it what that means.
 */
const OtherTabs = () => {
  const { t } = useTranslation("shell");
  const { arrivals, count } = useOtherTabs();
  if (count === 0) {
    return null;
  }
  return (
    <Popover>
      <PopoverTrigger
        className="text-muted-foreground w-full justify-start gap-2 px-2 text-xs"
        data-no-drag
        data-variant="ghost"
      >
        <ArrowLeftRightIcon
          aria-hidden="true"
          className="tab-sync size-3 shrink-0"
          data-arrived={arrivals > 0 ? "" : undefined}
          key={arrivals}
        />
        <span className="truncate">
          {t("otherTab.open", { count: count + 1 })}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="flex w-72 flex-col gap-2 p-4"
        side="top"
        sideOffset={8}
      >
        <PopoverTitle className="font-display text-base font-semibold">
          {t("otherTab.title")}
        </PopoverTitle>
        <p className="text-muted-foreground text-sm text-pretty">
          {t("otherTab.text")}
        </p>
      </PopoverContent>
    </Popover>
  );
};

/** The way to the overview of all keys, where people look for help. */
const ShortcutsButton = () => {
  const { t } = useTranslation("shell");
  const label = t("commands.app.shortcuts");
  return (
    <KeyTip command="app.shortcuts" iconOnly label={label}>
      <Button
        aria-label={label}
        data-variant="ghost"
        onClick={openShortcutHelp}
      >
        <KeyboardIcon aria-hidden="true" />
      </Button>
    </KeyTip>
  );
};

/** A small "Beta" in the sidebar; what it means unfolds above it. */
const BetaBadge = () => {
  const { t } = useTranslation("shell");
  return (
    <Popover>
      <PopoverTrigger data-size="beta" data-variant="outline">
        {t("start:beta.label")}
      </PopoverTrigger>
      <PopoverContent align="end" data-size="beta" side="top">
        <PopoverTitle>{t("settings:beta.section")}</PopoverTitle>
        <BetaText />
      </PopoverContent>
    </Popover>
  );
};

const Sidebar = ({ route }: { route: Route }) => {
  const { t } = useTranslation("shell");
  return (
    <aside
      className="flex h-full min-w-0 flex-col gap-3 p-2"
      data-drag-region
      data-region=""
      data-ring="inset"
      data-slot="app-sidebar"
    >
      <ProjectMenu />
      <SearchButton />
      <nav
        aria-label={t("nav.label")}
        className="urahn-scroll flex min-h-0 flex-1 flex-col gap-4 pt-1"
      >
        {NAV_GROUPS.map((group) => (
          <div className="flex flex-col gap-px" key={group.key}>
            <p className="text-muted-foreground px-2 pb-1 text-[0.6875rem] font-medium tracking-wide uppercase opacity-80">
              {t(`nav.${group.key}`)}
            </p>
            {group.items.map((item) => (
              <NavLink item={item} key={item.view} route={route} />
            ))}
          </div>
        ))}
      </nav>
      <div className="flex flex-col gap-1">
        <OtherTabs />
        <BackupStatus />
        <div className="flex items-center gap-0.5" data-no-drag>
          <div className="min-w-0 flex-1">
            <NavLink item={SETTINGS_ITEM} route={route} />
          </div>
          <ChangeHistory />
          <ShortcutsButton />
          <BetaBadge />
        </div>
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
  const [sliding, setSliding] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const slides = useRef(0);
  const onLayoutChange = (
    layout: number[],
    details: ResizableLayoutChangeDetails
  ) => {
    const element = frame.current;
    const sidebar = element?.querySelector<HTMLElement>(
      '[data-slot="app-sidebar"]'
    );
    if (!(element && sidebar)) {
      return;
    }
    const width = slideWidth(
      details.reason,
      layout,
      element.offsetWidth,
      sidebar.offsetWidth
    );
    if (width === null) {
      return;
    }
    slides.current += 1;
    const ticket = slides.current;
    sidebar.style.width = `${width}px`;
    setSliding(true);
    const panels = [...element.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child.dataset.slot === "resizable-panel"
    );
    const run = async () => {
      await slidePanels(panels, layout, element.offsetWidth);
      if (ticket === slides.current) {
        sidebar.style.removeProperty("width");
        setSliding(false);
      }
    };
    void run();
  };
  return (
    <Resizable
      autoSaveId="tilia.sidebar"
      className="h-full"
      controller={sidebarLayout}
      data-app-frame=""
      data-sliding={sliding ? "" : undefined}
      onLayoutChange={onLayoutChange}
      ref={frame}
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
        <div className="h-full min-w-0">{children}</div>
      </ResizablePanel>
    </Resizable>
  );
};

/**
 * On a phone the page has the whole screen, its header is the only bar
 * (`components/phone-nav.tsx`). The same sidebar comes in from the side as
 * a sheet, with the project's name at its top, and leaves again once a
 * page is chosen.
 */
const MobileChrome = ({
  route,
  children,
}: {
  route: Route;
  children: ReactNode;
}) => {
  const { t } = useTranslation("shell");
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">{children}</div>
      <Drawer controller={sidebarDrawer} preventEdgeSwipe side="start">
        <DrawerBackdrop />
        <DrawerContent data-kind="sidebar" initialFocus="content">
          <DrawerTitle className="sr-only">{t("nav.label")}</DrawerTitle>
          <Sidebar route={route} />
        </DrawerContent>
      </Drawer>
    </div>
  );
};

/** Frame around every project view: navigation, search, global dialogs. */
export const ProjectShell = () => {
  const route = useRoute();
  const mobile = useIsMobile();
  useCommand("app.sidebar", toggleSidebar);
  // In a text field the keys undo typing first (`stepWithKeys`).
  useCommand("app.undo", () => {
    void stepWithKeys("undo", "keys");
  });
  useCommand("app.redo", () => {
    void stepWithKeys("redo", "keys");
  });
  useCommand("app.search", () => {
    if (!focusSearch()) {
      openPalette();
    }
  });
  useCommand("app.settings", () => {
    navigate({ view: "settings" });
  });
  // A register's own "new" (N for a new place) comes first, whichever was
  // bound last.
  useCommand("app.newPerson", openNewPerson, {
    when: () => !isBound("list.new"),
  });
  useCommand("app.export", () => {
    openExport();
  });
  useCommand("app.regions", () => {
    moveRegion(1);
  });
  useCommand("app.regionsBack", () => {
    moveRegion(-1);
  });
  useCommand("app.contextMenu", openFocusedMenu);
  useRevealKeys();
  useEffect(() => {
    recordVisit(route);
    // The link a hover card belongs to is gone after a navigation.
    personCard.close();
    sidebarDrawer.close();
  }, [route]);
  const outlet = (
    <main className="bg-background flex h-full min-w-0 flex-col" data-region="">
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
      <GoKeys />
      <CommandPalette />
      <ShortcutHelp />
      <ContextMenu />
      <PersonCard />
      <ExportDialog />
      <ProjectsDialog />
      <WelcomeDialog />
      <TutorialPlayer />
      <ImportReportDialog />
    </>
  );
};
