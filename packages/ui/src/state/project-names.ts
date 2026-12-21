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

/** Projects under the names they bear now, as far as this device saw them. */
export const withNames = (projects: readonly ProjectRef[]): ProjectRef[] =>
  projects.map((project) => ({
    ...project,
    name: nameOf(project.id).get() ?? project.name,
  }));
