import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import {
  duplicateProject,
  projectName,
  renameProject,
  useApp,
} from "../state/app";
import { renameLinkedFile, useLinkedFile } from "../state/linked-file";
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

/** "Meine Familie Kopie", or with a number where that name is taken. */
const copyName = (): string => {
  const state = useApp.getState();
  const taken = new Set(state.projects.map((project) => project.name));
  const name = i18n.t("shell:project.copyName", { name: projectName(state) });
  let free = name;
  for (let count = 2; taken.has(free); count += 1) {
    free = `${name} ${count}`;
  }
  return free;
};

/** Copies the open project, opens the copy and says that it did. */
export const runDuplicate = async (): Promise<void> => {
  const original = projectName(useApp.getState());
  const copied = await run(async () => await duplicateProject(copyName()));
  if (copied) {
    toast.success(i18n.t("shell:project.duplicated"), {
      description: i18n.t("shell:project.duplicatedHint", { name: original }),
    });
  }
};
