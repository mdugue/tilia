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
  MenuGroup,
  MenuGroupLabel,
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
  CopyIcon,
  FileUpIcon,
  FolderInputIcon,
  ImportIcon,
  HardDriveDownloadIcon,
  KeyboardIcon,
  LayersIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShareIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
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
  useKeptInFile,
} from "../components/backup-card";
import type { BackupLine } from "../components/backup-card";
import { ContextMenu } from "../components/context-menu";
import { TiesDialog } from "../components/editors/child-ties";
import { IconButton } from "../components/icon-button";
import { PersonCard, personCard } from "../components/person-card";
import { InFileIcon, STORAGE_ICON } from "../components/storage-info";
import { TutorialPlayer } from "../components/tutorials/tutorial-video";
import { useTranslation } from "../i18n";
import type { CommandId } from "../keys/catalog";
import { isBound, useCommand, useKeyHint } from "../keys/commands";
import { GO_COMMAND, GoKeys } from "../keys/go-keys";
import { KeyTip } from "../keys/key-tip";
import { Keys } from "../keys/keys";
import { moveRegion, openFocusedMenu } from "../keys/regions";
import { useRevealKeys } from "../keys/reveal";
import { focusSearch } from "../keys/targets";
import { runLinkFile, runSave } from "../lib/backup-action";
import { run } from "../lib/run";
import { stepWithKeys } from "../lib/undo-keys";
import { useIsMobile } from "../lib/use-media-query";
import { byRecent, projectName, useApp } from "../state/app";
import type { BackupLevel } from "../state/backup";
import { addedPages } from "../state/extension";
import {
  followFullView,
  leaveFullView,
  useFullView,
  watchFullScreen,
} from "../state/full-view";
import { recordVisit } from "../state/history";
import { useLinkedFile } from "../state/linked-file";
import { pickAndImport } from "../state/merging";
import { pickAndOpen } from "../state/opening";
import { useOtherTabs } from "../state/other-tabs";
import { usePreviewFeatures } from "../state/preview-features";
import {
  formatRoute,
  navigate,
  sectionHref,
  sectionOf,
  useRoute,
} from "../state/router";
import type { Route } from "../state/router";
import { useStorageKind } from "../state/storage";
import { STORAGE_KEYS } from "../state/storage-keys";
import { openNewPerson, openPalette } from "../state/ui";
import { ViewOutlet } from "../views/registry";
import { MergeWithDialogs } from "../views/sanity/duplicates/merge-with";
import { MergeDialog } from "../views/sanity/merge-dialog";
import { BetaText } from "../views/settings-about";
import { ChangeHistory } from "./change-history";
import { CommandPalette } from "./command-palette";
import { ExportDialog, openExport } from "./export-dialog";
import { FileChoiceDialog } from "./file-choice-dialog";
import { FileStateDialog } from "./file-state-dialog";
import { ImportReportDialog } from "./import-report-dialog";
import { Logo } from "./logo";
import { NAV_GROUPS, navItemShown, SETTINGS_ITEM } from "./nav";
import type { NavItem } from "./nav";
import { usePageTitle } from "./page-title";
import {
  CreateProjectDialog,
  DuplicateDialog,
  openCreateProject,
  openDuplicate,
} from "./project-actions";
import {
  LinkedProjectIcon,
  openProjects,
  ProjectsDialog,
  switchTo,
} from "./projects-dialog";
import { openRename, RenameDialog } from "./rename-dialog";
import { openShortcutHelp, ShortcutHelp } from "./shortcut-help";
import {
  SIDEBAR_PANEL,
  sidebarDrawer,
  sidebarLayout,
  slideSidebar,
  toggleSidebar,
} from "./sidebar-layout";
import { WelcomeDialog } from "./welcome-dialog";

interface NavEntryProps {
  active: boolean;
  command?: CommandId;
  href: string;
  icon: LucideIcon;
  label: string;
}

const NavEntry = ({
  active,
  command,
  href,
  icon: Icon,
  label,
}: NavEntryProps) => (
  <KeyTip command={command} inline label={label} side="right">
    <a
      aria-current={active ? "page" : undefined}
      // A slot of its own, or KeyTip gives it the trigger's button look.
      data-slot="nav-link"
      className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground relative isolate flex h-7 w-full items-center gap-2.5 rounded-md px-2 text-left no-underline transition-colors aria-[current=page]:font-medium pointer-coarse:h-9"
      href={href}
    >
      {active ? (
        <ViewTransition
          // Within a section it stands still, and nothing is taken of it.
          default="none"
          name="nav-indicator"
          share="indicator"
        >
          <span
            aria-hidden="true"
            className="bg-control-hover absolute inset-0 -z-10 rounded-md"
          />
        </ViewTransition>
      ) : null}
      <Icon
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

const NavLink = ({ item, route }: { item: NavItem; route: Route }) => {
  const { t } = useTranslation("shell");
  return (
    <NavEntry
      active={sectionOf(route) === item.view}
      command={GO_COMMAND.get(item.view)}
      href={sectionHref(item.view, route)}
      icon={item.icon}
      label={t(`nav.${item.view}`)}
    />
  );
};

/** The pages of an app built on Urahn, at the end of the tools. */
const AddedNavLinks = ({ route }: { route: Route }) => {
  const { t } = useTranslation("shell");
  return addedPages().map(({ icon, id, label }) => (
    <NavEntry
      active={route.view === "extra" && route.page === id}
      href={formatRoute({ page: id, view: "extra" })}
      icon={icon}
      key={id}
      label={t(label)}
    />
  ));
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

/**
 * What can be done with the open tree as a whole, and the ways to another
 * one, behind its name (D-136).
 */
const ProjectMenu = () => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  const kept = useKeptInFile();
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
        <MenuItem onSelect={openRename} value="rename">
          <PencilIcon aria-hidden="true" />
          {t("project.rename")}
        </MenuItem>
        {kept ? (
          <MenuItem
            onSelect={() => {
              void runLinkFile();
            }}
            value="move"
          >
            <FolderInputIcon aria-hidden="true" />
            {t("project.move")}
          </MenuItem>
        ) : (
          <MenuItem
            onSelect={() => {
              void runSave();
            }}
            value="backup"
          >
            <HardDriveDownloadIcon aria-hidden="true" />
            {t("project.backup")}
          </MenuItem>
        )}
        <MenuItem onSelect={openDuplicate} value="duplicate">
          <CopyIcon aria-hidden="true" />
          {t("project.duplicate")}
        </MenuItem>
        <MenuItem
          onSelect={() => {
            void run(pickAndImport);
          }}
          value="import"
        >
          <ImportIcon aria-hidden="true" />
          {t("project.import")}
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
        <MenuSeparator />
        <MenuItem
          onSelect={() => {
            openCreateProject();
          }}
          value="new"
        >
          <PlusIcon aria-hidden="true" />
          {t("project.new")}
        </MenuItem>
        <MenuItem
          onSelect={() => {
            void run(pickAndOpen);
          }}
          value="open"
        >
          <FileUpIcon aria-hidden="true" />
          {t("project.open")}
        </MenuItem>
        <MenuSeparator />
        {others.length > 0 ? (
          <MenuGroup>
            <MenuGroupLabel>{t("menu:file.recent")}</MenuGroupLabel>
            {others.map((project) => (
              <MenuItem
                key={project.id}
                onSelect={() => {
                  void switchTo(project);
                }}
                value={`project:${project.id}`}
              >
                <LinkedProjectIcon project={project} />
                <span className="min-w-0 flex-1 truncate">
                  {project.name}
                  {project.folderName ? (
                    <span className="text-muted-foreground">
                      {` · ${project.folderName}`}
                    </span>
                  ) : null}
                </span>
              </MenuItem>
            ))}
          </MenuGroup>
        ) : null}
        <MenuItem
          onSelect={() => {
            openProjects();
          }}
          value="projects"
        >
          <LayersIcon aria-hidden="true" />
          {t("project.all")}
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
  const storage = useStorageKind();
  if (storage !== "memory") {
    return null;
  }
  return (
    <output
      data-beside=""
      className="border-border bg-warning-soft text-warning flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 text-xs"
      data-slot="memory-warning"
    >
      <span className="flex min-w-0 flex-1 basis-60 items-start gap-2">
        <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
        {t("project.memoryWarning")}
      </span>
      <Button onClick={runSave}>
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
 * How often the place the work is saved in has changed while the app is
 * open: with another project, or another file of the same one. Counted once
 * the place is `known`.
 */
const useArrivals = (known: boolean): number => {
  const projectId = useApp((state) => state.project?.ref.id ?? "");
  const moves = useLinkedFile((state) => state.moves);
  const key = known ? `${projectId}:${moves}` : null;
  const [seen, setSeen] = useState({ count: 0, key });
  if (key !== null && seen.key !== key) {
    // The first place that is known is where the work is, not a change.
    setSeen({ count: seen.key === null ? 0 : seen.count + 1, key });
  }
  return seen.count;
};

/** A file or the browser while all is well, else a dot in its colour. */
const PlaceSign = ({ line }: { line: BackupLine }) => {
  if (line.level !== "calm") {
    return (
      <span className="flex w-3.5 shrink-0 justify-center">
        <BackupDot level={line.level} />
      </span>
    );
  }
  const Icon = line.file ? InFileIcon : STORAGE_ICON.browser;
  return (
    <Icon
      aria-hidden="true"
      className={`size-3.5 shrink-0 ${line.file?.pending ? "animate-pulse motion-reduce:animate-none" : ""}`}
    />
  );
};

/** The last letters of a file's name with its ending. */
const FILE_END = /.{0,2}\.[^.]+$/u;

/** A file's name, cut in its middle: its ending says what it is. */
const FileName = ({ name }: { name: string }) => {
  const end = FILE_END.exec(name)?.[0] ?? "";
  return (
    <span aria-hidden="true" className="flex min-w-0 whitespace-pre">
      <span className="truncate">
        {name.slice(0, name.length - end.length)}
      </span>
      <span className="shrink-0">{end}</span>
    </span>
  );
};

/**
 * For projects kept by the browser, right under the tree's name: the file
 * it is kept in, or how far it is ahead of its backup, in a line that is
 * quiet until something is due. Behind it the card with the one thing to
 * do. Its sign and words stand under the logo and the name, and light up
 * once when the work is saved in another place than before.
 */
const BackupStatus = () => {
  const name = useApp(projectName);
  // A folder has no line, until it can no longer be written.
  const line = useBackupLine();
  const arrivals = useArrivals(line !== null);
  const [open, setOpen] = useState(false);
  if (!line) {
    return null;
  }
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        className={`h-6 w-full justify-start gap-[0.6875rem] ps-[0.5625rem] pe-2 text-xs ${LINE_CLASS[line.level]}`}
        data-no-drag
        data-variant="ghost"
      >
        <span
          className="save-place inline-flex min-w-0 items-center gap-[inherit]"
          data-arrived={arrivals > 0 ? "" : undefined}
          key={arrivals}
        >
          <PlaceSign line={line} />
          {line.file ? (
            <>
              <span className="sr-only">{line.label}</span>
              <FileName name={line.file.name} />
            </>
          ) : (
            <span className="truncate">{line.label}</span>
          )}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="flex w-80 flex-col gap-3 p-4"
        side="bottom"
        sideOffset={4}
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
    <IconButton
      command="app.shortcuts"
      label={label}
      onClick={openShortcutHelp}
    >
      <KeyboardIcon aria-hidden="true" />
    </IconButton>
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
  // A section comes and goes with its preview switch.
  usePreviewFeatures();
  return (
    <aside
      className="flex h-full min-w-0 flex-col gap-3 p-2"
      data-drag-region
      data-region=""
      data-ring="inset"
      data-slot="app-sidebar"
    >
      <div className="flex flex-col">
        <ProjectMenu />
        <BackupStatus />
      </div>
      <SearchButton />
      <nav
        aria-label={t("nav.label")}
        className="urahn-scroll flex min-h-0 flex-1 flex-col gap-4 pt-1"
      >
        {NAV_GROUPS.map((group) => (
          <div className="flex flex-col gap-px" key={group.key}>
            <p className="text-muted-foreground px-2 pb-1 text-xs font-medium">
              {t(`nav.${group.key}`)}
            </p>
            {group.items.filter(navItemShown).map((item) => (
              <NavLink item={item} key={item.view} route={route} />
            ))}
            {group.key === "groupTools" ? (
              <AddedNavLinks route={route} />
            ) : null}
          </div>
        ))}
      </nav>
      <div className="flex flex-col gap-1">
        <OtherTabs />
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
  const frame = useRef<HTMLDivElement>(null);
  const onLayoutChange = (
    layout: number[],
    details: ResizableLayoutChangeDetails
  ) => {
    if (frame.current) {
      void slideSidebar(frame.current, layout, details.reason);
    }
  };
  return (
    <Resizable
      autoSaveId={STORAGE_KEYS.sidebar}
      className="h-full"
      controller={sidebarLayout}
      data-app-frame=""
      onLayoutChange={onLayoutChange}
      ref={frame}
    >
      <ResizablePanel
        collapsible
        defaultSize="256px"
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

/** Keeps the full view with the address, and with what the browser does. */
const FullViewWatch = ({ route }: { route: Route }) => {
  const on = useFullView((state) => state.on);
  // Before Escape means anything else on the page.
  useCommand("tree.leaveFull", leaveFullView, { enabled: on });
  // With the page, not after it: the next one comes with its header.
  useLayoutEffect(() => {
    followFullView(route);
  }, [route]);
  useEffect(() => {
    const stop = watchFullScreen();
    return () => {
      stop();
      leaveFullView();
    };
  }, []);
  return null;
};

/**
 * Whether the phone's chrome stands around the page. The two are different
 * trees, so changing over builds the page anew, and what is typed on it and
 * its draft would be gone: not while a page is edited (a phone that is
 * turned, a window drawn narrower), nor while a full view has the window at
 * another size.
 */
const useMobileChrome = (): boolean => {
  const narrow = useIsMobile();
  const [mobile, setMobile] = useState(narrow);
  // Asked only while the two differ: a draft that opens or closes would
  // otherwise render the whole shell once more.
  const isEditing = useApp(
    (state) => mobile !== narrow && state.draft !== null
  );
  const held = useFullView((state) => state.held) || isEditing;
  if (!held && mobile !== narrow) {
    setMobile(narrow);
    return narrow;
  }
  return mobile;
};

/** Frame around every project view: navigation, search, global dialogs. */
export const ProjectShell = () => {
  const route = useRoute();
  const mobile = useMobileChrome();
  usePageTitle(route);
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
      <FullViewWatch route={route} />
      <GoKeys />
      <CommandPalette />
      <ShortcutHelp />
      <ContextMenu />
      <PersonCard />
      <ExportDialog />
      <FileChoiceDialog />
      <FileStateDialog />
      <ProjectsDialog />
      <CreateProjectDialog />
      <DuplicateDialog />
      <RenameDialog />
      <WelcomeDialog />
      <TutorialPlayer />
      <ImportReportDialog />
      <MergeDialog />
      <TiesDialog />
      <MergeWithDialogs />
    </>
  );
};
