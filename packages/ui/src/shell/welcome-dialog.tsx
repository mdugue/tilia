import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  createDrawerController,
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  ChevronRightIcon,
  FileUpIcon,
  FlaskConicalIcon,
  LockIcon,
  TriangleAlertIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { EmptyPicture } from "../components/empty-picture";
import { FileDrop } from "../components/file-drop";
import { IconButton } from "../components/icon-button";
import { LanguageSelect } from "../components/language-select";
import { PersistenceNote } from "../components/storage-info";
import { TutorialTile } from "../components/tutorials/tutorial-video";
import type { TutorialId } from "../components/tutorials/tutorials";
import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import { MOBILE_QUERY, useIsMobile } from "../lib/use-media-query";
import { usePlatform, useReplaceable } from "../state/app";
import { openDropped, pickAndOpen } from "../state/opening";
import { navigate } from "../state/router";
import { welcomePreference } from "../state/settings";
import { useStorageKind } from "../state/storage";
import {
  openCreateProject,
  DemoProgress,
  useDemoLoader,
} from "./project-actions";
import { sidebarDrawer } from "./sidebar-layout";

/** A dialog on a large screen, a sheet from below on a phone. */
const welcomeDialog = createDialogController();
const welcomeSheet = createDrawerController();

/** Opens the welcome, over whatever is shown. */
export const openWelcome = (): void => {
  // Whatever opens it from the sheet on a phone leaves the sheet behind.
  sidebarDrawer.close();
  const mobile = globalThis.matchMedia(MOBILE_QUERY).matches;
  void (mobile ? welcomeSheet : welcomeDialog).open();
};

/** Closes the welcome; it does not open by itself again. */
const closeWelcome = (): void => {
  welcomePreference.set("seen");
  welcomeDialog.close();
  welcomeSheet.close();
};

/** The videos that go with the three ways to begin. */
const WELCOME_TUTORIALS: readonly TutorialId[] = [
  "addRelatives",
  "openGedcom",
  "views",
];

interface TaskProps {
  icon: LucideIcon;
  title: string;
  description: string;
  lead?: boolean;
  onSelect: () => void;
  /** A second, smaller way at the end of the row, in place of the arrow. */
  extra?: ReactNode;
}

/** One thing to begin with, as one large button. */
const Task = ({
  icon: Icon,
  title,
  description,
  lead = false,
  onSelect,
  extra,
}: TaskProps) => (
  <div
    className="flex flex-wrap items-center"
    data-lead={lead || undefined}
    data-slot="welcome-task"
  >
    <button
      className="flex min-w-[15rem] flex-1 items-center gap-3.5 px-4 py-3 text-left"
      onClick={onSelect}
      type="button"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg"
        data-slot="welcome-task-icon"
      >
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[0.9375rem] font-semibold">{title}</span>
        <span
          className="text-[0.8125rem] text-pretty"
          data-slot="welcome-task-text"
        >
          {description}
        </span>
      </span>
      {extra ? null : (
        <ChevronRightIcon
          aria-hidden="true"
          className="hidden size-4 shrink-0 sm:block"
        />
      )}
    </button>
    {extra}
  </div>
);

const KEPT_LINE = {
  account: "kept.account",
  browser: "kept.line",
  desktop: "kept.line",
  memory: "kept.memory",
} as const;

/** Where projects are kept, in a line, with the whole story unfolding under it. */
const Kept = () => {
  const { t } = useTranslation("welcome");
  const platform = usePlatform();
  const storage = useStorageKind();
  const volatile = storage === "memory";
  const Icon = volatile ? TriangleAlertIcon : LockIcon;
  return (
    <Collapsible className="flex min-w-0 flex-1 flex-col">
      <p
        className={`flex items-baseline gap-2 text-[0.8125rem] ${volatile ? "text-warning" : "text-muted-foreground"}`}
      >
        {/* Stands on the first line's baseline, whatever font draws it. */}
        <Icon
          aria-hidden="true"
          className={`size-3.5 shrink-0 ${volatile ? "" : "text-accent"}`}
        />
        <span className="text-pretty">
          {t(KEPT_LINE[storage])}{" "}
          <CollapsibleTrigger className="text-foreground text-[length:inherit] underline underline-offset-2">
            {t("kept.more")}
          </CollapsibleTrigger>
        </span>
      </p>
      <CollapsiblePanel>
        <div className="text-muted-foreground flex flex-col gap-1.5 ps-5.5 pt-2 text-[0.8125rem] text-pretty">
          <p>{t(`data.${storage}`)}</p>
          {storage === "browser" ? <PersistenceNote /> : null}
          {storage === "browser" && platform.linkedFiles ? (
            <p>{t("data.fileTip")}</p>
          ) : null}
          <p>{t(`backup.${storage}`)}</p>
          <p>{t("videos.consent")}</p>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};

interface WelcomeBodyProps {
  /** The heading and lead, in the parts of the dialog or the sheet. */
  head: ReactNode;
  demo: ReturnType<typeof useDemoLoader>;
  onCreate: () => void;
}

/** Opens a chosen file; the welcome goes once it is open. */
const importAndClose = async (): Promise<void> => {
  if (await run(pickAndOpen)) {
    closeWelcome();
  }
};

/** Opens a file dropped on the welcome, as one chosen there. */
const openDroppedAndClose = ([file]: File[]): void => {
  if (!file) {
    return;
  }
  void run(async () => {
    if (await openDropped(file)) {
      closeWelcome();
    }
  });
};

/** The welcome takes a dropped file and shows where it would land. */
const DROP_CLASS =
  "has-[[data-dragging]]:outline-accent has-[[data-dragging]]:outline-2 has-[[data-dragging]]:outline-dashed has-[[data-dragging]]:-outline-offset-8";

/** What the dialog and the phone's sheet both hold, under their heading. */
const WelcomeBody = ({ head, demo, onCreate }: WelcomeBodyProps) => {
  const { t } = useTranslation("welcome");
  const loading = demo.progress !== null;
  // A zone of its own inside the dialog: the dialog's content keeps its
  // own slot, which the drop zone would otherwise take over.
  return (
    <FileDrop className="contents" onFiles={openDroppedAndClose}>
      <div className="flex flex-col items-center gap-4">
        <div className="-mx-2 flex items-center justify-between self-stretch">
          <LanguageSelect compact label={t("language")} />
          <IconButton
            label={t("common:actions.close")}
            disabled={loading}
            onClick={closeWelcome}
          >
            <XIcon aria-hidden="true" />
          </IconButton>
        </div>
        {/* Reaches up between the two controls, so it takes no line of its own. */}
        <EmptyPicture className="-mt-12 w-40 sm:w-48" motif="tree" />
        <div className="flex max-w-sm flex-col gap-2 text-center">{head}</div>
      </div>
      {loading ? (
        <div className="py-6">
          <DemoProgress progress={demo.progress ?? 0} />
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <Task
            description={t("tasks.own.description")}
            icon={UserRoundIcon}
            lead
            onSelect={onCreate}
            title={t("tasks.own.title")}
          />
          <div className="flex flex-col" data-slot="welcome-tasks">
            <Task
              description={t("tasks.import.description")}
              icon={FileUpIcon}
              onSelect={() => {
                void importAndClose();
              }}
              title={t("tasks.import.title")}
            />
            <Task
              description={t("tasks.demo.description")}
              extra={
                <button
                  aria-label={t("start:demo.actionLarge")}
                  className="ms-[4.1875rem] mb-3 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:ms-0 sm:me-3 sm:mb-0"
                  data-slot="welcome-task-extra"
                  onClick={() => {
                    void demo.load("large");
                  }}
                  title={t("start:demo.actionLarge")}
                  type="button"
                >
                  {t("start:demo.large")}
                </button>
              }
              icon={FlaskConicalIcon}
              onSelect={() => {
                void demo.load("small");
              }}
              title={t("start:demo.title")}
            />
          </div>
        </div>
      )}
      <section aria-labelledby="welcome-videos" className="flex flex-col gap-3">
        <h3
          className="text-muted-foreground text-[0.8125rem] font-medium"
          id="welcome-videos"
        >
          {t("videos.title")}
        </h3>
        {/* On a phone they go on to the side, large enough to read their titles. */}
        <ul
          className="-mx-4 flex scroll-px-4 list-none gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0"
          data-slot="welcome-videos"
        >
          {WELCOME_TUTORIALS.map((id) => (
            <li className="w-40 shrink-0 sm:w-auto sm:min-w-0" key={id}>
              <TutorialTile id={id} />
            </li>
          ))}
        </ul>
      </section>
      <footer data-slot="welcome-footer">
        <Kept />
      </footer>
    </FileDrop>
  );
};

const leaveOnClose = (next: boolean) => {
  if (!next) {
    welcomePreference.set("seen");
  }
};

/**
 * The first thing a new user sees, over the empty project the app made for
 * them: what they want to
 * do, three short videos, and where their data stays. A dialog on a large
 * screen; on a phone a sheet from below that a swipe puts away. Every way
 * out leads into the app.
 */
export const WelcomeDialog = () => {
  const { t } = useTranslation("welcome");
  // Open at the very first start, until it is closed once.
  const first = welcomePreference.get().value === "first";
  const mobile = useIsMobile();
  const demo = useDemoLoader(closeWelcome);
  const loading = demo.progress !== null;
  // The empty project the app made is already the place to begin in.
  const replaceable = useReplaceable();
  const create = () => {
    if (replaceable) {
      closeWelcome();
      navigate({ view: "overview" });
      return;
    }
    openCreateProject(closeWelcome);
  };
  const sheet = (
    <Drawer
      controller={welcomeSheet}
      defaultOpen={first}
      dismissible={!loading}
      onOpenChange={leaveOnClose}
    >
      <DrawerBackdrop />
      <DrawerContent
        aria-busy={loading}
        className={DROP_CLASS}
        data-size="welcome"
        initialFocus="content"
      >
        <div aria-hidden="true" data-slot="grip" />
        <div
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto"
          data-slot="welcome-scroll"
        >
          <WelcomeBody
            demo={demo}
            head={
              <>
                <DrawerTitle>{t("title")}</DrawerTitle>
                <DrawerDescription>{t("lead")}</DrawerDescription>
              </>
            }
            onCreate={create}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
  const dialog = (
    <Dialog
      controller={welcomeDialog}
      defaultOpen={first}
      dismissible={!loading}
      onOpenChange={leaveOnClose}
    >
      <DialogBackdrop data-size="welcome" />
      <DialogContent
        aria-busy={loading}
        className={DROP_CLASS}
        data-size="welcome"
        initialFocus="content"
      >
        <WelcomeBody
          demo={demo}
          head={
            <>
              <DialogTitle>{t("title")}</DialogTitle>
              <DialogDescription>{t("lead")}</DialogDescription>
            </>
          }
          onCreate={create}
        />
      </DialogContent>
    </Dialog>
  );
  return mobile ? sheet : dialog;
};
