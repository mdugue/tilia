import type { ProjectRef } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import {
  FileUpIcon,
  FlaskConicalIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  HardDriveIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import type { DragEvent } from "react";

import { useLocale, useTranslation } from "../i18n";
import { run } from "../lib/run";
import {
  createProject,
  deleteProject,
  importFile,
  loadDemoProject,
  openFolder,
  openProject,
  pickAndImport,
  useApp,
  usePlatform,
} from "../state/app";
import type { DemoKind } from "../state/app";
import { Logo } from "./logo";

const CreateProjectDialog = () => {
  const { t } = useTranslation("start");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const submit = async () => {
    const chosen = name.trim() || t("create.defaultName");
    setOpen(false);
    await run(async () => {
      await createProject(chosen);
    });
  };
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger data-variant="solid">
        <PlusIcon aria-hidden="true" />
        {t("create.action")}
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <DialogTitle>{t("create.title")}</DialogTitle>
          <Field>
            <FieldLabel>{t("create.nameLabel")}</FieldLabel>
            <Input
              autoFocus
              onValueChange={(value: string) => {
                setName(value);
              }}
              placeholder={t("create.defaultName")}
              value={name}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose>{t("common:actions.cancel")}</DialogClose>
            <Button data-variant="solid" type="submit">
              {t("common:actions.create")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const ProjectRow = ({ project }: { project: ProjectRef }) => {
  const { t } = useTranslation("start");
  const locale = useLocale();
  const isFolder = project.location === "folder";
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("delete.confirm"),
      description: t(
        isFolder ? "delete.forgetDescription" : "delete.description",
        { name: project.name }
      ),
      title: t("delete.title"),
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
              ? ` · ${new Date(project.updatedAt).toLocaleDateString(locale)}`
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

const PERCENT = 100;

/** The two demo projects; shows progress while the large one is built. */
const DemoButtons = () => {
  const { t } = useTranslation("start");
  const [progress, setProgress] = useState<number | null>(null);
  const load = async (kind: DemoKind) => {
    setProgress(0);
    await run(async () => {
      await loadDemoProject(kind, setProgress);
    });
    setProgress(null);
  };
  if (progress !== null) {
    return (
      <Progress
        aria-label={t("demo.loading")}
        className="w-full"
        value={Math.round(progress * PERCENT)}
      >
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        data-variant="solid"
        onClick={async () => {
          await load("small");
        }}
      >
        {t("demo.action")}
      </Button>
      <Button
        onClick={async () => {
          await load("large");
        }}
      >
        {t("demo.actionLarge")}
      </Button>
    </div>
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
  const platform = usePlatform();
  const projects = useApp((state) => state.projects);
  const opening = useApp((state) => state.phase === "opening");
  const [dragging, setDragging] = useState(false);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the whole screen is a drop target for import files; the same action is available through the import button
    <main
      className="tilia-scroll bg-background h-full"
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
      <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-10 px-6 py-12 md:py-20">
        <header className="flex flex-col gap-4">
          <Logo className="size-14" />
          <div>
            <h1 className="text-5xl leading-none font-semibold tracking-tight">
              Tilia
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">{t("tagline")}</p>
          </div>
        </header>

        <section
          aria-busy={opening}
          className={`grid gap-3 sm:grid-cols-2 ${opening ? "pointer-events-none opacity-60" : ""}`}
        >
          <div className="bg-elevated shadow-soft flex flex-col gap-3 rounded-3xl p-6 sm:col-span-2">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <FlaskConicalIcon aria-hidden="true" className="size-5" />
              {t("demo.title")}
            </h2>
            <p className="text-muted-foreground text-sm">
              {t("demo.description")}
            </p>
            <DemoButtons />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <CreateProjectDialog />
            <Button
              onClick={async () => {
                await run(pickAndImport);
              }}
            >
              <FileUpIcon aria-hidden="true" />
              {t("import.action")}
            </Button>
            {platform.supportsFolders ? (
              <>
                <Button
                  onClick={async () => {
                    await run(async () => await openFolder("open"));
                  }}
                >
                  <FolderOpenIcon aria-hidden="true" />
                  {t("folder.open")}
                </Button>
                <Button
                  onClick={async () => {
                    await run(async () => await openFolder("create"));
                  }}
                >
                  <FolderPlusIcon aria-hidden="true" />
                  {t("folder.create")}
                </Button>
              </>
            ) : null}
          </div>
          <p className="text-muted-foreground text-xs sm:col-span-2">
            {dragging ? t("import.drop") : t("import.description")}
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">{t("projects.title")}</h2>
          {opening ? (
            <output className="text-muted-foreground text-sm">
              {t("opening")}
            </output>
          ) : null}
          {projects.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("projects.empty")}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {projects.map((project) => (
                <ProjectRow key={project.id} project={project} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};
