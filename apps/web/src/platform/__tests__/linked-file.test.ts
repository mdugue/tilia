import { describe, expect, test } from "bun:test";

import { UnsupportedFileTypeError } from "@urahn/core";

import { createLinkedFileAdapter } from "../linked-file";
import type { FileSlot, LinkedFileHost } from "../linked-file";

/** A handle of a browser that renames files; a name that is taken is refused. */
const movable = (sizes: Map<string, number>, first: FileSlot): FileSlot => {
  let { name } = first;
  const handle = {
    ...first,
    move: async (to: string) => {
      if (sizes.has(to)) {
        throw new DOMException("Taken.", "NoModificationAllowedError");
      }
      sizes.set(to, sizes.get(name) ?? 0);
      sizes.delete(name);
      name = to;
      await Promise.resolve();
    },
  };
  return Object.defineProperty(handle, "name", { get: () => name });
};

/** A save dialog that answers at once, and the sizes of its files by name. */
const createHost = () => {
  const sizes = new Map<string, number>();
  const slot = (name: string): FileSlot => ({
    createWritable: async () => {
      let size = 0;
      return await Promise.resolve({
        close: async () => {
          sizes.set(name, size);
          await Promise.resolve();
        },
        write: async (data: ArrayBuffer) => {
          size = data.byteLength;
          await Promise.resolve();
        },
      });
    },
    getFile: async () => {
      const size = sizes.get(name);
      if (size === undefined) {
        throw new DOMException("The file is gone.", "NotFoundError");
      }
      return await Promise.resolve({
        arrayBuffer: async () => await Promise.resolve(new ArrayBuffer(size)),
        lastModified: 1,
        size,
      });
    },
    name,
  });
  const links = new Map<string, Parameters<typeof host.save>[0]>();
  const host: LinkedFileHost<FileSlot> = {
    // As the system dialog does, it leaves an empty file at the place.
    choose: async (suggestedName) => {
      sizes.set(suggestedName, 0);
      return await Promise.resolve(slot(suggestedName));
    },
    forget: async (projectId) => {
      links.delete(projectId);
      await Promise.resolve();
    },
    get: async (projectId) =>
      await Promise.resolve(links.get(projectId) ?? null),
    // As if the user picked the one file there is.
    pick: async () => {
      const [name] = sizes.keys();
      return await Promise.resolve(name === undefined ? null : slot(name));
    },
    save: async (record) => {
      links.set(record.id, record);
      await Promise.resolve();
    },
  };
  return { host, sizes };
};

/** A handle that takes one of the same name for the same file. */
const sameByName = (slot: FileSlot | null): FileSlot | null =>
  slot &&
  Object.assign(slot, {
    isSameEntry: async (other: FileSlot) =>
      await Promise.resolve(other.name === slot.name),
  });

const FILE = "Vogel.urahn";

describe("a file chosen for a project", () => {
  test("knows whether it is another project's file", async () => {
    const { host } = createHost();
    const files = createLinkedFileAdapter({
      ...host,
      choose: async (name) => sameByName(await host.choose(name)),
    });
    const first = await files.choose(FILE);
    await first?.linkTo("first");
    const again = await files.choose(FILE);
    expect(await again?.isFileOf("first")).toBe(true);
    expect(await again?.isFileOf("second")).toBe(false);
    const other = await files.choose("Lindner.urahn");
    expect(await other?.isFileOf("first")).toBe(false);
  });
});

describe("the dialog for a file", () => {
  test("opens beside the file of the project it is asked from", async () => {
    const { host } = createHost();
    const beside: (string | undefined)[] = [];
    const files = createLinkedFileAdapter({
      ...host,
      choose: async (name, startIn) => {
        beside.push(startIn?.name);
        return await host.choose(name);
      },
      pick: async (extensions, startIn) => {
        beside.push(startIn?.name);
        return await host.pick(extensions);
      },
    });
    const first = await files.choose(FILE, "project");
    await first?.linkTo("project");
    await files.choose("Lindner.urahn", "project");
    await files.pick(["urahn"], "project");
    expect(beside).toEqual([undefined, FILE, FILE]);
  });
});

describe("a file picked to be opened", () => {
  test("is read, and tied to a project as the app's own", async () => {
    const { host, sizes } = createHost();
    sizes.set(FILE, 5);
    const files = createLinkedFileAdapter(host);
    const picked = await files.pick(["urahn"]);
    expect(picked?.file.bytes.length).toBe(5);

    await picked?.place.linkTo("project");
    const written = await files.write(
      "project",
      async () => await Promise.resolve(new Uint8Array(7))
    );
    expect(written).toBe("written");
    const read = await files.read("project");
    expect(read?.file.bytes.length).toBe(7);
  });

  test("of another kind is refused", async () => {
    const { host, sizes } = createHost();
    sizes.set("Foto.jpg", 5);
    const files = createLinkedFileAdapter(host);
    await expect(files.pick(["urahn", "ged"])).rejects.toThrow(
      UnsupportedFileTypeError
    );
  });

  test("changed outside is the app's own again once read and tied anew", async () => {
    const { host, sizes } = createHost();
    sizes.set(FILE, 5);
    const files = createLinkedFileAdapter(host);
    const picked = await files.pick(["urahn"]);
    await picked?.place.linkTo("old");
    const read = await files.read("old");
    await read?.place.linkTo("new");
    const written = await files.write(
      "new",
      async () => await Promise.resolve(new Uint8Array(7))
    );
    expect(written).toBe("written");
  });
});

describe("the file of a project", () => {
  test("takes a new name where the browser renames files", async () => {
    const { host, sizes } = createHost();
    sizes.set(FILE, 5);
    const files = createLinkedFileAdapter({
      ...host,
      pick: async (extensions) => {
        const picked = await host.pick(extensions);
        return picked && movable(sizes, picked);
      },
    });
    const picked = await files.pick(["urahn"]);
    const linked = await picked?.place.linkTo("project");
    expect(linked?.canRename).toBe(true);

    const renamed = await files.rename("project", "Specht.urahn");
    expect(renamed?.name).toBe("Specht.urahn");
    expect([...sizes.keys()]).toEqual(["Specht.urahn"]);

    sizes.set("Meise.urahn", 3);
    expect(await files.rename("project", "Meise.urahn")).toBeNull();
    const kept = await files.get("project");
    expect(kept?.name).toBe("Specht.urahn");
  });

  test("keeps its name where the browser cannot rename it", async () => {
    const { host, sizes } = createHost();
    sizes.set(FILE, 5);
    const files = createLinkedFileAdapter(host);
    const picked = await files.pick(["urahn"]);
    const linked = await picked?.place.linkTo("project");
    expect(linked?.canRename).toBe(false);
    expect(await files.rename("project", "Specht.urahn")).toBeNull();
  });
});
