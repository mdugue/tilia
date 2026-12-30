import { Button } from "@ui-sdk/react/button";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import type { ProjectRef } from "@urahn/core";
import {
  CheckIcon,
  FileUpIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { FileDrop } from "../components/file-drop";
import { IconButton } from "../components/icon-button";
import { InFileIcon, STORAGE_ICON } from "../components/storage-info";
import { useLocale, useTranslation } from "../i18n";
import { confirm } from "../lib/confirm";
import { formatDay } from "../lib/format-day";
import { run } from "../lib/run";
import {
  deleteProject,
  openFolder,
  openProject,
  useApp,
  usePlatform,
  useReplaceable,
} from "../state/app";
import { linkedFileOf } from "../state/linked-file";
import { openOrImportDropped, pickAndOpen } from "../state/opening";
import { useStorageKind } from "../state/storage";
import { openCreateProject } from "./project-actions";
import { openWelcome } from "./welcome-dialog";

const projectsDialog = createDialogController();

/** How a project is shown by where it is kept. */
const PROJECT_ICON: Record<ProjectRef["location"], LucideIcon> = {
  account: STORAGE_ICON.account,
  folder: FolderOpenIcon,
  opfs: STORAGE_ICON.browser,
};

/** A folder outside the library is only taken off the list; the rest is deleted. */
const REMOVE_KEYS = {
  account: {
    confirm: "delete.confirm",
    description: "delete.accountDescription",
    title: "delete.title",
  },
  folder: {
    confirm: "delete.forgetConfirm",
    description: "delete.forgetDescription",
    title: "delete.forgetTitle",
  },
  opfs: {
    confirm: "delete.confirm",
    description: "delete.description",
    title: "delete.title",
  },
} as const;

/** Opens the list of every project on this device. */
export const openProjects = (): void => {
  void projectsDialog.open();
};

const closeProjects = (): void => {
  projectsDialog.close();
};

/** Opens a project from a list and puts the list away. */
export const switchTo = async (ref: ProjectRef): Promise<void> => {
  closeProjects();
  if (useApp.getState().project?.ref.id === ref.id) {
    return;
  }
  await run(async () => {
    await openProject(ref);
  });
};

/** The name of the file a project is kept in step with, once it is read. */
const useLinkedName = (projectId: string): string | null => {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const read = async () => {
      const file = await linkedFileOf(projectId);
      if (current) {
        setName(file?.name ?? null);
      }
    };
    void read();
    return () => {
      current = false;
    };
  }, [projectId]);
  return name;
};

/** The sign of a project by where it is kept, a file on the computer first. */
const ProjectIcon = ({
  className,
  inFile,
  location,
}: {
  className?: string;
  inFile: boolean;
  location: ProjectRef["location"];
}) => {
  const Icon = inFile ? InFileIcon : PROJECT_ICON[location];
  return <Icon aria-hidden="true" className={className} />;
};

/** The same for a list that says nothing else of the file. */
export const LinkedProjectIcon = ({ project }: { project: ProjectRef }) => (
  <ProjectIcon
    inFile={useLinkedName(project.id) !== null}
    location={project.location}
  />
);

const ProjectRow = ({ project }: { project: ProjectRef }) => {
  const { t } = useTranslation("start");
  const locale = useLocale();
  const current = useApp((state) => state.project?.ref.id === project.id);
  // The empty project the app made goes by itself once another opens.
  const passing = useReplaceable() && current;
  const keys = REMOVE_KEYS[project.location];
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t(keys.confirm),
      description: t(keys.description),
      destructive: project.location !== "folder",
      title: t(keys.title, { name: project.folderName ?? project.name }),
    });
    if (agreed) {
      await run(async () => {
        await deleteProject(project);
      });
    }
  };
  const file = useLinkedName(project.id);
  let place = t(`location.${project.location}`);
  if (file) {
    place = t("location.file", { name: file });
  } else if (project.folderName) {
    place = t("location.folderNamed", { name: project.folderName });
  }
  return (
    <li className="flex items-center gap-1 pe-1" data-slot="project-row">
      <button
        aria-current={current ? "true" : undefined}
        className="hover:bg-muted flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-left"
        onClick={() => {
          void switchTo(project);
        }}
        type="button"
      >
        <ProjectIcon
          className="text-muted-foreground size-4 shrink-0"
          inFile={file !== null}
          location={project.location}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{project.name}</span>
          <span className="text-muted-foreground block truncate text-xs">
            {place}
            {project.updatedAt
              ? ` · ${formatDay(project.updatedAt, locale)}`
              : ""}
          </span>
        </span>
        {current ? (
          <CheckIcon
            aria-label={t("projects.current")}
            className="text-accent size-4 shrink-0"
          />
        ) : null}
      </button>
      {passing ? null : (
        <IconButton
          label={`${t(keys.confirm)}: ${project.name}`}
          // Deleting a project with many media files takes a moment.
          onClick={remove}
        >
          <Trash2Icon aria-hidden="true" />
        </IconButton>
      )}
    </li>
  );
};

/** One line on where projects are kept, with the way to the full story. */
const StorageNote = () => {
  const { t } = useTranslation("start");
  const storage = useStorageKind();
  const Icon = STORAGE_ICON[storage];
  const volatile = storage === "memory";
  return (
    <p
      className={`flex items-baseline gap-2 text-sm ${
        volatile
          ? "bg-warning-soft text-warning rounded-xl px-3 py-2"
          : "text-muted-foreground"
      }`}
      data-slot="storage-note"
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 translate-y-0.5" />
      <span className="text-pretty">
        {t(`storage.${storage}`)}{" "}
        <button
          className="underline underline-offset-2"
          onClick={() => {
            closeProjects();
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

/** Runs a way to another project and puts the list away once it is open. */
const leaveFor = (work: () => Promise<boolean>) => async () => {
  await run(async () => {
    if (await work()) {
      closeProjects();
    }
  });
};

/** The ways to a project that is not in the list yet. */
const ProjectActions = ({ onCreate }: { onCreate: () => void }) => {
  const { t } = useTranslation("start");
  const platform = usePlatform();
  return (
    <div className="flex flex-wrap gap-2" data-slot="form-actions">
      <Button data-variant="solid" onClick={onCreate}>
        <PlusIcon aria-hidden="true" />
        {t("create.action")}
      </Button>
      <Button onClick={leaveFor(pickAndOpen)}>
        <FileUpIcon aria-hidden="true" />
        {t("import.action")}
      </Button>
      {/* In the browser a project file does what a folder did (D-119). */}
      {platform.openFolder ? (
        <>
          <Button
            data-variant="ghost"
            onClick={leaveFor(async () => await openFolder("open"))}
          >
            <FolderOpenIcon aria-hidden="true" />
            {t("folder.open")}
          </Button>
          <Button
            data-variant="ghost"
            onClick={leaveFor(async () => await openFolder("create"))}
          >
            <FolderPlusIcon aria-hidden="true" />
            {t("folder.create")}
          </Button>
        </>
      ) : null}
    </div>
  );
};

const importFirst = ([file]: File[]) => {
  if (file) {
    closeProjects();
    void run(async () => {
      await openOrImportDropped(file);
    });
  }
};

/**
 * Every project on this device: switch to one, delete one, or start
 * another. A file dropped on it is opened, or imported into the open one.
 */
export const ProjectsDialog = () => {
  const { t } = useTranslation("start");
  const projects = useApp((state) => state.projects);
  const opening = useApp((state) => state.phase === "opening");
  return (
    <Dialog controller={projectsDialog}>
      <DialogBackdrop />
      <DialogContent aria-busy={opening} className="group" data-size="projects">
        {/* A zone of its own: the dialog's content keeps its own slot. */}
        <FileDrop className="contents" onFiles={importFirst}>
          <div className="flex items-start justify-between gap-3">
            <DialogTitle>{t("projects.title")}</DialogTitle>
            <DialogClose
              aria-label={t("common:actions.close")}
              className="-me-2 -mt-1"
              data-variant="ghost"
            >
              <XIcon aria-hidden="true" />
            </DialogClose>
          </div>
          <StorageNote />
          <p className="border-accent text-accent hidden rounded-2xl border-2 border-dashed px-4 py-8 text-center text-sm font-medium group-has-[[data-dragging]]:block">
            {t("import.drop")}
          </p>
          <ul
            className="urahn-scroll -mx-2 flex max-h-[50svh] flex-col gap-0.5 group-has-[[data-dragging]]:hidden"
            data-ring="inset"
          >
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </ul>
          <ProjectActions
            onCreate={() => {
              openCreateProject(closeProjects);
            }}
          />
        </FileDrop>
      </DialogContent>
    </Dialog>
  );
};
