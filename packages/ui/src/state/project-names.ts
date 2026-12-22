import { createLocalStorage } from "@ui-sdk/core";
import type { ProjectRef } from "@urahn/core";

import { projectKey } from "./storage-keys";

const nameOf = (projectId: string) =>
  createLocalStorage(projectKey("name", projectId));

/**
 * Notes the name a project bears. It is kept in the project itself, which a
 * list does not open; the platform only knows the name it was created with.
 */
export const rememberName = (projectId: string, name: string): void => {
  nameOf(projectId).set(name);
};

/**
 * Projects under the names they bear now, as far as this device saw them.
 * A folder copied or renamed by hand is told apart by its own name.
 */
export const withNames = (
  projects: readonly ProjectRef[],
  known: (projectId: string) => string | null = (projectId) =>
    nameOf(projectId).get()
): ProjectRef[] =>
  projects.map((project) => {
    const name = known(project.id) ?? project.name;
    return project.location === "folder" && name !== project.name
      ? { ...project, folderName: project.name, name }
      : { ...project, name };
  });
