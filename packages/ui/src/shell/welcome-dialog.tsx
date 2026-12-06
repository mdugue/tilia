import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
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
import { useState } from "react";
import type { ReactNode } from "react";

import { LanguageSelect } from "../components/language-select";
import { PersistenceNote } from "../components/storage-info";
import { TutorialRow } from "../components/tutorials/tutorial-video";
import type { TutorialId } from "../components/tutorials/tutorials";
import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import { useIsMobile } from "../lib/use-media-query";
import { pickAndImport, usePlatform, useReplaceable } from "../state/app";
import { navigate } from "../state/router";
import { useStorageKind } from "../state/storage";
import { closeWelcome, useUi } from "../state/ui";
import { Logo } from "./logo";
import {
  CreateProjectDialog,
  DemoProgress,
  useDemoLoader,
} from "./project-actions";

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
    className="flex flex-wrap items-center rounded-xl border"
    data-lead={lead || undefined}
    data-slot="welcome-task"
  >
    <button
      className="flex min-w-[15rem] flex-1 items-center gap-3.5 rounded-xl px-4 py-3.5 text-left"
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
        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0" />
      )}
    </button>
    {extra}
  </div>
);

/** Where projects are kept, in a line, with the whole story unfolding under it. */
const Kept = () => {
  const { t } = useTranslation("welcome");
  const platform = usePlatform();
  const storage = useStorageKind();
  const [open, setOpen] = useState(false);
  const volatile = storage === "memory";
  const Icon = volatile ? TriangleAlertIcon : LockIcon;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <p
        className={`flex items-start gap-2 text-[0.8125rem] ${volatile ? "text-warning" : "text-muted-foreground"}`}
      >
        <Icon
          aria-hidden="true"
          className={`mt-0.5 size-3.5 shrink-0 ${volatile ? "" : "text-accent"}`}
        />
        <span className="text-pretty">
          {t(volatile ? "kept.memory" : "kept.line")}{" "}
          <button
            aria-expanded={open}
            className="text-foreground underline underline-offset-2"
            onClick={() => {
              setOpen((was) => !was);
            }}
            type="button"
          >
            {t("kept.more")}
          </button>
        </span>
      </p>
      <Collapsible open={open}>
        <CollapsiblePanel>
          <div className="text-muted-foreground flex flex-col gap-1.5 ps-5.5 text-[0.8125rem] text-pretty">
            <p>{t(`data.${storage}`)}</p>
            {storage === "browser" ? <PersistenceNote /> : null}
            {platform.kind === "web" && platform.supportsFolders ? (
              <p>{t("data.folderTip")}</p>
            ) : null}
            <p>{t(`backup.${storage}`)}</p>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
};

interface WelcomeBodyProps {
  /** The heading and lead, in the parts of the dialog or the sheet. */
  head: ReactNode;
  demo: ReturnType<typeof useDemoLoader>;
  onCreate: () => void;
}

/** What the dialog and the phone's sheet both hold, under their heading. */
const WelcomeBody = ({ head, demo, onCreate }: WelcomeBodyProps) => {
  const { t } = useTranslation("welcome");
  const loading = demo.progress !== null;
  return (
    <>
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Logo className="size-11" detailed />
          <div className="flex flex-col gap-1.5">{head}</div>
        </div>
        <Button
          aria-label={t("common:actions.close")}
          data-variant="ghost"
          disabled={loading}
          onClick={closeWelcome}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      {loading ? (
        <div className="py-6">
          <DemoProgress progress={demo.progress ?? 0} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Task
            description={t("tasks.own.description")}
            icon={UserRoundIcon}
            lead
            onSelect={onCreate}
            title={t("tasks.own.title")}
          />
          <Task
            description={t("tasks.import.description")}
            icon={FileUpIcon}
            onSelect={() => {
              void run(async () => {
                if (await pickAndImport()) {
                  closeWelcome();
                }
              });
            }}
            title={t("tasks.import.title")}
          />
          <Task
            description={t("tasks.demo.description")}
            extra={
              <button
                aria-label={t("start:demo.actionLarge")}
                className="ms-[4.1875rem] mb-3.5 shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium sm:ms-0 sm:me-3 sm:mb-0"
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
      )}
      <section aria-labelledby="welcome-videos" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <h3 className="text-sm font-semibold" id="welcome-videos">
            {t("videos.title")}
          </h3>
          <p className="text-muted-foreground text-xs">{t("videos.consent")}</p>
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
          {WELCOME_TUTORIALS.map((id) => (
            <li className="min-w-0" key={id}>
              <TutorialRow id={id} />
            </li>
          ))}
        </ul>
      </section>
      <footer className="flex flex-wrap items-center gap-3 pt-1">
        <Kept />
        <LanguageSelect compact label={t("language")} />
      </footer>
    </>
  );
};

const leaveOnClose = (next: boolean) => {
  if (!next) {
    closeWelcome();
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
  const open = useUi((state) => state.welcomeOpen);
  const mobile = useIsMobile();
  const [creating, setCreating] = useState(false);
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
    setCreating(true);
  };
  const sheet = (
    <Drawer dismissible={!loading} onOpenChange={leaveOnClose} open={open}>
      <DrawerBackdrop />
      <DrawerContent
        aria-busy={loading}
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
    <Dialog dismissible={!loading} onOpenChange={leaveOnClose} open={open}>
      <DialogBackdrop />
      <DialogContent
        aria-busy={loading}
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
  return (
    <>
      {mobile ? sheet : dialog}
      <CreateProjectDialog
        onCreated={closeWelcome}
        onOpenChange={setCreating}
        open={creating}
      />
    </>
  );
};
