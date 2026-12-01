import { describe, expect, test } from "bun:test";

import { createDesktopPlatform } from "../index";
import { createFakeDeps } from "./fakes";

const LIBRARY = "/home/Documents/Urahn";
const REGISTRY = "/config/tilia/projects.json";

const createExternalProject = async (
  deps: ReturnType<typeof createFakeDeps>,
  folder: string
): Promise<void> => {
  await deps.fs.mkdir(folder, { recursive: true });
  await deps.fs.writeFile(`${folder}/tree.sqlite`, new Uint8Array([1, 2]));
};

describe("desktop platform", () => {
  test("describes itself", () => {
    const platform = createDesktopPlatform(createFakeDeps());
    expect(platform.kind).toBe("desktop");
    expect(platform.supportsFolders).toBe(true);
  });

  test("createProject makes de-duplicated folders in the library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    const first = await platform.createProject("Familie: Meier");
    const second = await platform.createProject("Familie: Meier");

    expect(first.ref).toMatchObject({
      id: `${LIBRARY}/Familie Meier.tilia`,
      location: "folder",
      name: "Familie Meier",
    });
    expect(second.ref.id).toBe(`${LIBRARY}/Familie Meier 2.tilia`);
    expect(deps.calls[0]).toEqual({
      args: { create: true, path: `${first.ref.id}/tree.sqlite` },
      command: "db_open",
    });
  });

  test("importProject writes the bytes as tree.sqlite, then opens", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const sqlite = new Uint8Array([83, 81, 76]);

    const project = await platform.importProject("Import", sqlite);

    const databasePath = `${LIBRARY}/Import.tilia/tree.sqlite`;
    expect(deps.fs.files.get(databasePath)).toEqual(sqlite);
    expect(deps.calls).toEqual([
      { args: { create: false, path: databasePath }, command: "db_open" },
    ]);
    expect(project.ref.name).toBe("Import");
  });

  test("listProjects merges the library with remembered folders", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    await platform.createProject("Library");
    await deps.fs.mkdir(`${LIBRARY}/Not a project`);
    await deps.fs.mkdir(`${LIBRARY}/Empty.tilia`);
    await createExternalProject(deps, "/usb/External.tilia");
    await deps.fs.mkdir("/config/tilia", { recursive: true });
    await deps.fs.writeTextFile(
      REGISTRY,
      JSON.stringify({ folders: ["/usb/External.tilia", "/gone/Lost.tilia"] })
    );

    const projects = await platform.listProjects();

    expect(projects.map((project) => project.id)).toEqual([
      "/usb/External.tilia",
      `${LIBRARY}/Library.tilia`,
    ]);
    expect(projects.every((project) => project.location === "folder")).toBe(
      true
    );
  });

  test("listProjects still finds projects in the former Tilia library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const legacy = "/home/Documents/Tilia/Old.tilia";
    await createExternalProject(deps, legacy);

    const projects = await platform.listProjects();
    expect(projects.map((project) => project.id)).toEqual([legacy]);

    deps.calls.length = 0;
    await platform.openProject({ id: legacy, location: "folder", name: "Old" });
    expect(deps.calls.map((call) => call.command)).toEqual(["db_open"]);
  });

  test("listProjects is empty before the library exists", async () => {
    const platform = createDesktopPlatform(createFakeDeps());
    expect(await platform.listProjects()).toEqual([]);
  });

  test("openProject asks for scope only outside the library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const { ref } = await platform.createProject("Inside");
    await createExternalProject(deps, "/usb/Outside.tilia");
    deps.calls.length = 0;

    await platform.openProject(ref);
    await platform.openProject({
      id: "/usb/Outside.tilia",
      location: "folder",
      name: "Outside",
    });

    expect(deps.calls.map((call) => call.command)).toEqual([
      "db_open",
      "project_allow",
      "db_open",
    ]);
    expect(
      platform.openProject({
        id: "/gone/Lost.tilia",
        location: "folder",
        name: "",
      })
    ).rejects.toThrow("Project folder not found");
  });

  test("deleteProject removes library folders from disk", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const { ref, media } = await platform.createProject("Doomed");
    await media.put(
      { extension: "jpg", sha256: "c3".repeat(32) },
      new Uint8Array([1])
    );

    await platform.deleteProject(ref);

    expect(deps.calls.at(-1)).toEqual({
      args: { path: `${ref.id}/tree.sqlite` },
      command: "db_close",
    });
    expect(await deps.fs.exists(ref.id)).toBe(false);
    expect([...deps.fs.files.keys()]).toEqual([]);
    expect(await deps.fs.exists(LIBRARY)).toBe(true);
  });

  test("deleteProject only forgets folders outside the library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    await createExternalProject(deps, "/usb/Keep.tilia");
    deps.answers.open = "/usb/Keep.tilia";
    const opened = await platform.openFolder?.("open");
    expect(await deps.fs.readTextFile(REGISTRY)).toContain("/usb/Keep.tilia");

    await platform.deleteProject(
      opened?.ref ?? { id: "", location: "folder", name: "" }
    );

    expect(deps.fs.files.has("/usb/Keep.tilia/tree.sqlite")).toBe(true);
    expect(await deps.fs.readTextFile(REGISTRY)).not.toContain("Keep.tilia");
    expect(await platform.listProjects()).toEqual([]);
  });

  test("openFolder('open') rejects folders that are not projects", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    expect(await platform.openFolder?.("open")).toBeNull();

    await deps.fs.mkdir("/usb/Photos", { recursive: true });
    deps.answers.open = "/usb/Photos";
    expect(platform.openFolder?.("open")).rejects.toThrow(
      "Not an Urahn project folder"
    );
    expect(deps.calls).toEqual([]);
  });

  test("openFolder('create') creates and remembers the chosen folder", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    expect(await platform.openFolder?.("create")).toBeNull();

    deps.answers.save = "/usb/Neue Forschung";
    const project = await platform.openFolder?.("create");

    expect(project?.ref).toMatchObject({
      id: "/usb/Neue Forschung.tilia",
      name: "Neue Forschung",
    });
    expect(deps.calls).toEqual([
      {
        args: { create: true, path: "/usb/Neue Forschung.tilia" },
        command: "project_allow",
      },
      {
        args: { create: true, path: "/usb/Neue Forschung.tilia/tree.sqlite" },
        command: "db_open",
      },
    ]);
    const listed = await platform.listProjects();
    expect(listed.map((ref) => ref.id)).toEqual(["/usb/Neue Forschung.tilia"]);
  });
});
