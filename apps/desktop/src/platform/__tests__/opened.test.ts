import { describe, expect, test } from "bun:test";

import { createSystemOpener } from "../opened";
import { createProjectManager } from "../projects";
import { createFakeDeps } from "./fakes";

const REGISTRY = "/config/urahn/projects.json";

const opener = (deps: ReturnType<typeof createFakeDeps>) =>
  createSystemOpener(deps.fs, createProjectManager(deps));

describe("createSystemOpener", () => {
  test("a family file is read, to be imported", async () => {
    const deps = createFakeDeps();
    const bytes = new TextEncoder().encode("0 HEAD");
    await deps.fs.mkdir("/home/Downloads");
    await deps.fs.writeFile("/home/Downloads/Meier.ged", bytes);

    const item = await opener(deps)({
      folder: false,
      path: "/home/Downloads/Meier.ged",
    });

    expect(item).toEqual({ file: { bytes, name: "Meier.ged" }, kind: "file" });
  });

  test("a .urahn file is read, to be imported, not taken for a folder", async () => {
    const deps = createFakeDeps();
    const bytes = new Uint8Array([80, 75, 3, 4]);
    await deps.fs.mkdir("/home/Downloads");
    await deps.fs.writeFile("/home/Downloads/Meier.urahn", bytes);

    const item = await opener(deps)({
      folder: false,
      path: "/home/Downloads/Meier.urahn",
    });

    expect(item).toEqual({
      file: { bytes, name: "Meier.urahn" },
      kind: "file",
    });
    expect(deps.calls).toEqual([]);
  });

  test("a project folder opens as it is and is remembered", async () => {
    const deps = createFakeDeps();
    const folder = "/media/stick/Meier.urahn";
    await deps.fs.mkdir(folder, { recursive: true });
    await deps.fs.writeFile(`${folder}/tree.sqlite`, new Uint8Array([1]));

    const item = await opener(deps)({ folder: true, path: folder });

    expect(item).toMatchObject({
      kind: "project",
      ref: { id: folder, location: "folder", name: "Meier" },
    });
    expect(deps.calls).toContainEqual({
      args: { create: false, path: folder },
      command: "project_allow",
    });
    expect(await deps.fs.readTextFile(REGISTRY)).toContain(folder);
  });

  test("a project folder without a tree is said to be none", async () => {
    const deps = createFakeDeps();
    const folder = "/media/stick/Meier.urahn";
    await deps.fs.mkdir(folder, { recursive: true });

    const failure: unknown = await opener(deps)({
      folder: true,
      path: folder,
    }).catch((error: unknown) => error);
    expect(failure).toMatchObject({ code: "not-project" });
    expect(deps.fs.files.has(REGISTRY)).toBe(false);
  });
});
