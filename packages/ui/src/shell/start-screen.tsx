import { Button } from "@ui-sdk/react/button";
import type { ProjectRef } from "@urahn/core";
import {
  FileUpIcon,
  FlaskConicalIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  HardDriveIcon,
  PlusIcon,
  TestTubeDiagonalIcon,
  Trash2Icon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { DragEvent, ReactNode } from "react";

import { STORAGE_ICON } from "../components/storage-info";
import { useLocale, useTranslation } from "../i18n";
import { confirm } from "../lib/confirm";
import { formatDay } from "../lib/format-day";
import { run } from "../lib/run";
import {
  deleteProject,
  importFile,
  openFolder,
  openProject,
  pickAndImport,
  useApp,
  usePlatform,
} from "../state/app";
import { useCanLinkFiles } from "../state/linked-file";
import { useStorageKind } from "../state/storage";
import { openWelcome } from "../state/ui";
import { Logo } from "./logo";
import {
  CreateProjectDialog,
  DemoProgress,
  useDemoLoader,
} from "./project-actions";

const ProjectRow = ({ project }: { project: ProjectRef }) => {
  const { t } = useTranslation("start");
  const locale = useLocale();
  const isFolder = project.location === "folder";
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t(isFolder ? "delete.forgetConfirm" : "delete.confirm"),
      description: t(
        isFolder ? "delete.forgetDescription" : "delete.description"
      ),
      destructive: !isFolder,
      title: t(isFolder ? "delete.forgetTitle" : "delete.title", {
        name: project.name,
      }),
    });
    if (agreed) {
      await run(async () => {
        await deleteProject(project);
      });
    }
  };
  return (
    <li className="bg-elevated shadow-soft flex items-center gap-1 rounded-2xl pe-2">
      <button
        className="hover:bg-muted flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 py-3.5 text-left"
        onClick={() => {
          void run(async () => {
            await openProject(project);
          });
        }}
        type="button"
      >
        {isFolder ? (
          <FolderOpenIcon aria-hidden="true" className="size-4 shrink-0" />
        ) : (
          <HardDriveIcon aria-hidden="true" className="size-4 shrink-0" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{project.name}</span>
          <span className="text-muted-foreground block truncate text-xs">
            {t(`location.${project.location}`)}
            {project.updatedAt
              ? ` · ${formatDay(project.updatedAt, locale)}`
              : ""}
          </span>
        </span>
      </button>
      <Button
        aria-label={`${t("delete.confirm")}: ${project.name}`}
        data-variant="ghost"
        onClick={() => {
          void remove();
        }}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </li>
  );
};

/** One line on where projects are kept, with the way to the full story. */
/** Says beside the name that this is not a finished version yet. */
const BetaBadge = () => {
  const { t } = useTranslation("start");
  return (
    <span
      className="border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"
      data-slot="beta-badge"
    >
      <TestTubeDiagonalIcon aria-hidden="true" className="size-3.5" />
      {t("beta.label")}
    </span>
  );
};

const StorageNote = () => {
  const { t } = useTranslation("start");
  const storage = useStorageKind();
  const Icon = STORAGE_ICON[storage];
  const volatile = storage === "memory";
  return (
    <p
      className={`flex items-start gap-2 text-sm ${
        volatile
          ? "bg-warning-soft text-warning rounded-xl px-3 py-2"
          : "text-muted-foreground"
      }`}
      data-slot="storage-note"
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span className="text-pretty">
        {t(`storage.${storage}`)}{" "}
        <button
          className="underline underline-offset-2"
          onClick={() => {
            openWelcome();
          }}
          type="button"
        >
          {t("storage.more")}
        </button>
      </span>
    </p>
  );
};

interface BeginRowProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}

/** One way to start: what it is, in a line, and the button that does it. */
const BeginRow = ({
  icon: Icon,
  title,
  description,
  children,
}: BeginRowProps) => (
  <li className="bg-elevated shadow-soft flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4">
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        <h3 className="font-medium">{title}</h3>
        <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
          {description}
        </p>
      </div>
    </div>
    <div className="flex shrink-0 flex-wrap gap-2 sm:max-w-[45%] sm:justify-end">
      {children}
    </div>
  </li>
);

const DemoRow = () => {
  const { t } = useTranslation("start");
  const demo = useDemoLoader();
  return (
    <BeginRow
      description={t("demo.description")}
      icon={FlaskConicalIcon}
      title={t("demo.title")}
    >
      {demo.progress === null ? (
        <>
          <Button
            onClick={async () => {
              await demo.load("small");
            }}
          >
            {t("demo.action")}
          </Button>
          <Button
            onClick={async () => {
              await demo.load("large");
            }}
          >
            {t("demo.actionLarge")}
          </Button>
        </>
      ) : (
        <div className="w-48">
          <DemoProgress progress={demo.progress} />
        </div>
      )}
    </BeginRow>
  );
};

/** New project, import and demo: the three ways to get a project. */
const BeginSection = ({ dragging }: { dragging: boolean }) => {
  const { t } = useTranslation("start");
  const platform = usePlatform();
  const storage = useStorageKind();
  const canLink = useCanLinkFiles();
  const [creating, setCreating] = useState(false);
  return (
    <section aria-labelledby="start-begin" className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold" id="start-begin">
        {t("begin.title")}
      </h2>
      <ul className="flex flex-col gap-3">
        <BeginRow
          description={t(`create.description.${canLink ? "file" : storage}`)}
          icon={PlusIcon}
          title={t("create.title")}
        >
          <Button
            data-variant="solid"
            onClick={() => {
              setCreating(true);
            }}
          >
            <PlusIcon aria-hidden="true" />
            {t("create.action")}
          </Button>
          {platform.supportsFolders ? (
            <Button
              onClick={async () => {
                await run(async () => await openFolder("create"));
              }}
            >
              <FolderPlusIcon aria-hidden="true" />
              {t("folder.create")}
            </Button>
          ) : null}
        </BeginRow>
        <BeginRow
          description={dragging ? t("import.drop") : t("import.description")}
          icon={FileUpIcon}
          title={t("import.title")}
        >
          <Button
            onClick={async () => {
              await run(pickAndImport);
            }}
          >
            <FileUpIcon aria-hidden="true" />
            {t("import.action")}
          </Button>
        </BeginRow>
        <DemoRow />
      </ul>
      <CreateProjectDialog onOpenChange={setCreating} open={creating} />
    </section>
  );
};

/** Projects already on this device, and the way to one in a folder. */
const OpenSection = ({ opening }: { opening: boolean }) => {
  const { t } = useTranslation("start");
  const platform = usePlatform();
  const projects = useApp((state) => state.projects);
  return (
    <section aria-labelledby="start-open" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-auto text-xl font-semibold" id="start-open">
          {t("projects.title")}
        </h2>
        {platform.supportsFolders ? (
          <Button
            onClick={async () => {
              await run(async () => await openFolder("open"));
            }}
          >
            <FolderOpenIcon aria-hidden="true" />
            {t("folder.open")}
          </Button>
        ) : null}
      </div>
      {opening ? (
        <output className="text-muted-foreground text-sm">
          {t("opening")}
        </output>
      ) : null}
      {projects.length === 0 ? (
        <div className="border-border text-muted-foreground rounded-2xl border border-dashed px-4 py-6 text-center text-sm">
          <p className="text-foreground font-medium">{t("projects.empty")}</p>
          <p className="mt-1">{t("projects.emptyHint")}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {projects.map((project) => (
            <ProjectRow key={project.id} project={project} />
          ))}
        </ul>
      )}
    </section>
  );
};

const readDropped = async (event: DragEvent): Promise<void> => {
  const [file] = event.dataTransfer.files;
  if (file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await importFile({ bytes, name: file.name });
  }
};

export const StartScreen = () => {
  const { t } = useTranslation("start");
  const hasProjects = useApp((state) => state.projects.length > 0);
  const opening = useApp((state) => state.phase === "opening");
  const [dragging, setDragging] = useState(false);
  const busy = opening ? "pointer-events-none opacity-60" : "";
  // A returning user wants a project first, a new one a way to begin.
  const openSection = <OpenSection opening={opening} />;

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the whole screen is a drop target for import files; the same action is available through the import button
    <main
      className="urahn-scroll bg-background h-full"
      data-drag-region
      data-slot="start-screen"
      onDragLeave={() => {
        setDragging(false);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void run(async () => {
          await readDropped(event);
        });
      }}
    >
      <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-10 px-5 py-12 sm:px-6 md:py-20">
        <header className="flex flex-col gap-4">
          <Logo className="size-14" detailed />
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-5xl leading-none font-semibold tracking-tight">
                Urahn
              </h1>
              <BetaBadge />
            </div>
            <p className="text-muted-foreground mt-2 text-lg">{t("tagline")}</p>
          </div>
          <p className="text-muted-foreground text-sm text-pretty">
            {t("beta.note")}
          </p>
          <StorageNote />
        </header>

        <div aria-busy={opening} className={`flex flex-col gap-10 ${busy}`}>
          {hasProjects ? openSection : null}
          <BeginSection dragging={dragging} />
          {hasProjects ? null : openSection}
        </div>

        <footer className="mt-auto">
          <Button
            className="text-muted-foreground"
            data-variant="ghost"
            onClick={() => {
              openWelcome();
            }}
          >
            {t("welcome:reopen")}
          </Button>
        </footer>
      </div>
    </main>
  );
};
