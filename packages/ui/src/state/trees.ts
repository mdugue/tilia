import { createLocalStorage } from "@ui-sdk/core";
import { treeStateOf } from "@urahn/core";
import type { DatabaseAdapter, ProjectRef } from "@urahn/core";

import { projectKey } from "./storage-keys";

const treeOf = (projectId: string) =>
  createLocalStorage(projectKey("tree", projectId));

/**
 * Notes which tree a project holds, so that a project file of that tree
 * opens the project instead of making a second one. Every copy of a tree
 * keeps its id (`tree_meta.tree_id`); the note is made when a project
 * opens, so a project not opened since is not known by it.
 */
export const rememberTree = async (
  projectId: string,
  db: Pick<DatabaseAdapter, "query">
): Promise<void> => {
  const { treeId } = await treeStateOf(db);
  if (treeId) {
    treeOf(projectId).set(treeId);
  }
};

/** The project of this device that holds the tree, the one used last first. */
export const projectOfTree = (
  treeId: string,
  projects: readonly ProjectRef[]
): ProjectRef | null =>
  projects.find((project) => treeOf(project.id).get() === treeId) ?? null;
