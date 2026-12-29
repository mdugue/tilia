import { describe, expect, test } from "bun:test";

import { createDesktopPlatform } from "../index";
import { createProjectManager } from "../projects";
import { createFakeDeps } from "./fakes";

const LIBRARY = "/home/Documents/Urahn";
const REGISTRY = "/config/urahn/projects.json";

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
    expect(platform.openFolder).toBeFunction();
  });

  test("createProject makes de-duplicated folders in the library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    const first = await platform.createProject("Familie: Meier");
    const second = await platform.createProject("Familie: Meier");

    expect(first.ref).toMatchObject({
      id: `${LIBRARY}/Familie Meier.urahn`,
      location: "folder",
      name: "Familie Meier",
    });
    expect(second.ref.id).toBe(`${LIBRARY}/Familie Meier 2.urahn`);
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

    const databasePath = `${LIBRARY}/Import.urahn/tree.sqlite`;
    expect(deps.fs.files.get(databasePath)).toEqual(sqlite);
    expect(deps.calls).toEqual([
      { args: { create: false, path: databasePath }, command: "db_open" },
    ]);
    expect(project.ref.name).toBe("Import");
  });

  test("an import that cannot be written leaves no project behind", async () => {
    const deps = createFakeDeps();
    const { writeFile } = deps.fs;
    deps.fs.writeFile = async (path, data) => {
      await writeFile(path, data.subarray(0, 1));
      throw new Error("No space left on device");
    };
    const platform = createDesktopPlatform(deps);
    await expect(
      platform.importProject("Import", new Uint8Array([83, 81, 76]))
    ).rejects.toThrow("No space left on device");
    expect(await platform.listProjects()).toEqual([]);
  });

  test("listProjects merges the library with remembered folders", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    await platform.createProject("Library");
    await deps.fs.mkdir(`${LIBRARY}/Not a project`);
    await deps.fs.mkdir(`${LIBRARY}/Empty.urahn`);
    await createExternalProject(deps, "/usb/External.urahn");
    await deps.fs.mkdir("/config/urahn", { recursive: true });
    await deps.fs.writeTextFile(
      REGISTRY,
      JSON.stringify({ folders: ["/usb/External.urahn", "/gone/Lost.urahn"] })
    );

    const projects = await platform.listProjects();

    expect(projects.map((project) => project.id)).toEqual([
      "/usb/External.urahn",
      `${LIBRARY}/Library.urahn`,
    ]);
    expect(projects.every((project) => project.location === "folder")).toBe(
      true
    );
  });

  test("listProjects is empty before the library exists", async () => {
    const platform = createDesktopPlatform(createFakeDeps());
    expect(await platform.listProjects()).toEqual([]);
  });

  test("openProject asks for scope only outside the library", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const { ref } = await platform.createProject("Inside");
    await createExternalProject(deps, "/usb/Outside.urahn");
    deps.calls.length = 0;

    await platform.openProject(ref);
    await platform.openProject({
      id: "/usb/Outside.urahn",
      location: "folder",
      name: "Outside",
    });

    expect(deps.calls.map((call) => call.command)).toEqual([
      "db_open",
      "project_allow",
      "db_open",
    ]);
    await expect(
      platform.openProject({
        id: "/gone/Lost.urahn",
        location: "folder",
        name: "",
      })
    ).rejects.toMatchObject({
      code: "folder-missing",
      params: { folder: "/gone/Lost.urahn" },
    });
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
    await createExternalProject(deps, "/usb/Keep.urahn");
    deps.answers.open = "/usb/Keep.urahn";
    const opened = await platform.openFolder?.("open");
    expect(await deps.fs.readTextFile(REGISTRY)).toContain("/usb/Keep.urahn");

    await platform.deleteProject(
      opened?.ref ?? { id: "", location: "folder", name: "" }
    );

    expect(deps.fs.files.has("/usb/Keep.urahn/tree.sqlite")).toBe(true);
    expect(await deps.fs.readTextFile(REGISTRY)).not.toContain("Keep.urahn");
    expect(await platform.listProjects()).toEqual([]);
  });

  test("opening the open project's folder again keeps its connection", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const before = await platform.createProject("Meier");
    deps.answers.open = before.ref.id;
    const again = await platform.openFolder?.("open");
    expect(again?.ref.id).toBe(before.ref.id);
    const closings = () =>
      deps.calls.filter(({ command }) => command === "db_close").length;

    // The app closes the project before once the next one is open.
    await before.db.close();
    await before.db.close();
    expect(closings()).toBe(0);

    await again?.db.close();
    expect(closings()).toBe(1);
  });

  test("a late goodbye to a deleted project leaves its successor open", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);
    const deleted = await platform.createProject("Meier");
    await platform.deleteProject(deleted.ref);
    const next = await platform.createProject("Meier");
    expect(next.ref.id).toBe(deleted.ref.id);
    const closings = () =>
      deps.calls.filter(({ command }) => command === "db_close").length;
    const before = closings();

    await deleted.db.close();
    expect(closings()).toBe(before);
    await next.db.close();
    expect(closings()).toBe(before + 1);
  });

  test("a folder handed over with a slash at its end is the one in the list", async () => {
    const deps = createFakeDeps();
    const projects = createProjectManager(deps);
    await createExternalProject(deps, "/usb/Keep.urahn");

    const first = await projects.adoptFolder("/usb/Keep.urahn");
    const second = await projects.adoptFolder("/usb/Keep.urahn/");

    expect(second?.id).toBe(first?.id);
    const listed = await projects.listProjects();
    expect(listed.map((ref) => ref.id)).toEqual(["/usb/Keep.urahn"]);
  });

  test("openFolder('open') rejects folders that are not projects", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    expect(await platform.openFolder?.("open")).toBeNull();

    await deps.fs.mkdir("/usb/Photos", { recursive: true });
    deps.answers.open = "/usb/Photos";
    await expect(platform.openFolder?.("open")).rejects.toMatchObject({
      code: "not-project",
      params: { folder: "Photos" },
    });
    expect(deps.calls).toEqual([]);
  });

  test("openFolder('create') creates and remembers the chosen folder", async () => {
    const deps = createFakeDeps();
    const platform = createDesktopPlatform(deps);

    expect(await platform.openFolder?.("create")).toBeNull();

    deps.answers.save = "/usb/Neue Forschung";
    const project = await platform.openFolder?.("create");

    expect(project?.ref).toMatchObject({
      id: "/usb/Neue Forschung.urahn",
      name: "Neue Forschung",
    });
    expect(deps.calls).toEqual([
      {
        args: { create: true, path: "/usb/Neue Forschung.urahn" },
        command: "project_allow",
      },
      {
        args: { create: true, path: "/usb/Neue Forschung.urahn/tree.sqlite" },
        command: "db_open",
      },
    ]);
    const listed = await platform.listProjects();
    expect(listed.map((ref) => ref.id)).toEqual(["/usb/Neue Forschung.urahn"]);
  });
});
