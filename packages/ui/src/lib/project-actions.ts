import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import {
  createProject,
  duplicateProject,
  mayLeaveProject,
  openProject,
  projectName,
  renameProject,
  useApp,
} from "../state/app";
import {
  chooseNewProjectFile,
  linkFile,
  renameLinkedFile,
  useLinkedFile,
} from "../state/linked-file";
import { storageKindOf } from "../state/storage";
import { run } from "./run";

/**
 * Renames the open project and with it its file on the computer (D-136).
 * The file goes first, while the click still counts for the browser; where
 * it keeps its name, a note says so.
 */
export const runRename = async (name: string): Promise<void> => {
  await run(async () => {
    const followed = await renameLinkedFile(name);
    await renameProject(name);
    const { file } = useLinkedFile.getState();
    if (!followed && file) {
      toast(i18n.t("transfer:file.nameKept", { name: file.name }));
    }
  });
};

/**
 * "Kopie von Meine Familie", or with a number where that name is taken. The
 * word comes first: names are cut at their end where there is little room,
 * and copy and original must not look alike there.
 */
export const copyName = (): string => {
  const state = useApp.getState();
  const taken = new Set(state.projects.map((project) => project.name));
  const name = i18n.t("shell:project.copyName", { name: projectName(state) });
  let free = name;
  for (let count = 2; taken.has(free); count += 1) {
    free = `${name} ${count}`;
  }
  return free;
};

/** A project about to be made. */
export interface NewProject {
  name: string;
  /** Kept in a file on the computer from the start; else where the app keeps it. */
  inFile: boolean;
  /** Runs once nothing is left to ask, before the project opens. */
  onAnswered: () => void;
}

/**
 * Makes a project and opens it. Its file is asked for first, while the
 * click still counts for the browser: who cancels there has made nothing.
 * False then, and when the page being edited stays.
 */
const make = async (
  { inFile, name, onAnswered }: NewProject,
  work: (name: string) => Promise<boolean>
): Promise<boolean> => {
  const made = await run(async () => {
    if (!(await mayLeaveProject())) {
      return false;
    }
    const place = inFile ? await chooseNewProjectFile(name) : null;
    if (inFile && !place) {
      return false;
    }
    onAnswered();
    if (!(await work(name))) {
      return false;
    }
    if (place) {
      await linkFile(place);
    }
    return true;
  });
  return made === true;
};

/** Makes an empty project and opens it. False when nothing was made. */
export const runCreate = async (project: NewProject): Promise<boolean> =>
  await make(project, createProject);

/** How long the note on the copy, with the way back, stays. */
const COPIED_MS = 10_000;

/**
 * Where the project just made is saved, in a sentence. Nothing in the
 * desktop app, where every project has its folder, nor while its file could
 * not be written: the status says so.
 */
const savedWhere = (): string | undefined => {
  const { platform } = useApp.getState();
  const { file, problem } = useLinkedFile.getState();
  if (file) {
    return problem === null
      ? i18n.t("shell:project.duplicatedInFile")
      : undefined;
  }
  return platform && storageKindOf(platform) === "browser"
    ? i18n.t("shell:project.duplicatedInBrowser")
    : undefined;
};

/**
 * Copies the open project, opens the copy and says which of the two is
 * worked on now, where it is saved, and how to get back.
 */
export const runDuplicate = async (copy: NewProject): Promise<boolean> => {
  const original = useApp.getState().project?.ref;
  const copied = await make(copy, duplicateProject);
  if (copied && original) {
    toast.success(i18n.t("shell:project.duplicated", { name: copy.name }), {
      action: {
        label: i18n.t("shell:project.toOriginal"),
        onAction: async () => {
          await run(async () => await openProject(original));
        },
      },
      description: savedWhere(),
      duration: COPIED_MS,
    });
  }
  return copied;
};
