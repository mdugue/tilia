import { describe, expect, test } from "bun:test";

import { createSystemOpener } from "../opened";
import { createFakeDeps } from "./fakes";

const REGISTRY = "/config/urahn/projects.json";

describe("createSystemOpener", () => {
  test("a family file is read, to be imported", async () => {
    const deps = createFakeDeps();
    const bytes = new TextEncoder().encode("0 HEAD");
    await deps.fs.mkdir("/home/Downloads");
    await deps.fs.writeFile("/home/Downloads/Meier.ged", bytes);

    const item = await createSystemOpener(deps)("/home/Downloads/Meier.ged");

    expect(item).toEqual({ file: { bytes, name: "Meier.ged" }, kind: "file" });
  });

  test("a project folder opens as it is and is remembered", async () => {
    const deps = createFakeDeps();
    const folder = "/media/stick/Meier.urahn";
    await deps.fs.mkdir(folder, { recursive: true });
    await deps.fs.writeFile(`${folder}/tree.sqlite`, new Uint8Array([1]));

    const item = await createSystemOpener(deps)(folder);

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

  test("a folder with a tree but another name is not a project", async () => {
    const deps = createFakeDeps();
    const folder = "/media/stick/Meier";
    await deps.fs.mkdir(folder, { recursive: true });
    await deps.fs.writeFile(`${folder}/tree.sqlite`, new Uint8Array([1]));

    expect(await createSystemOpener(deps)(folder)).toBeNull();
  });
});
