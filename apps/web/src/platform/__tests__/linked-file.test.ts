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
  // A new time with every write, as the system's clock gives it.
  const times = new Map<string, number>();
  const touch = (name: string): void => {
    times.set(name, (times.get(name) ?? 0) + 1);
  };
  const slot = (name: string): FileSlot => ({
    createWritable: async () => {
      let size = 0;
      return await Promise.resolve({
        close: async () => {
          sizes.set(name, size);
          touch(name);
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
        lastModified: times.get(name) ?? 0,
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
      touch(suggestedName);
      return await Promise.resolve(slot(suggestedName));
    },
    forget: async (projectId) => {
      links.delete(projectId);
      await Promise.resolve();
    },
    get: async (projectId) =>
      await Promise.resolve(links.get(projectId) ?? null),
    isSame: async (one, other) =>
      await Promise.resolve(one.name === other.name),
    list: async () => await Promise.resolve([...links.values()]),
    names: new Set(),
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

const FILE = "Vogel.urahn";

const bytesOf = (size: number) => async () =>
  await Promise.resolve(new Uint8Array(size));

describe("a file chosen for a project", () => {
  test("tells whose file it is already, and lets them write it again", async () => {
    const { host, sizes } = createHost();
    const files = createLinkedFileAdapter(host);
    const first = await files.choose(FILE);
    expect(first?.owners).toEqual([]);
    await first?.place.linkTo("first");
    expect(await files.write("first", bytesOf(7))).toBe("written");

    const other = await files.choose("Lindner.urahn");
    expect(other?.owners).toEqual([]);
    const again = await files.choose(FILE);
    expect(again?.owners).toEqual(["first"]);
    // The dialog has emptied it, which is no change from outside.
    expect(sizes.get(FILE)).toBe(0);
    expect(await files.write("first", bytesOf(7))).toBe("written");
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
    await first?.place.linkTo("project");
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

  test("does not take the name of another project's file", async () => {
    const { host, sizes } = createHost();
    const files = createLinkedFileAdapter({
      ...host,
      choose: async (name) => {
        const chosen = await host.choose(name);
        return chosen && movable(sizes, chosen);
      },
    });
    const own = await files.choose(FILE);
    await own?.place.linkTo("project");
    const other = await files.choose("Specht.urahn");
    await other?.place.linkTo("other");
    // It may lie in another folder, where nothing would refuse the name.
    sizes.delete("Specht.urahn");
    expect(await files.rename("project", "specht.urahn")).toBeNull();
    expect(await files.rename("project", "Meise.urahn")).not.toBeNull();
  });

  test("does not take the name of a file left behind, but its own again", async () => {
    const { host, sizes } = createHost();
    const files = createLinkedFileAdapter({
      ...host,
      choose: async (name) => {
        const chosen = await host.choose(name);
        return chosen && movable(sizes, chosen);
      },
    });
    const first = await files.choose(FILE);
    await first?.place.linkTo("project");
    const second = await files.choose("Specht.urahn");
    await second?.place.linkTo("project");
    // The browser would replace it, so the app must not ask it to.
    sizes.delete(FILE);
    expect(await files.rename("project", FILE)).toBeNull();
    expect(await files.rename("project", "Meise.urahn")).not.toBeNull();
    expect(await files.rename("project", "Specht.urahn")).not.toBeNull();
  });

  test("keeps its name where the browser takes the new one for unsafe", async () => {
    const { host, sizes } = createHost();
    const files = createLinkedFileAdapter({
      ...host,
      choose: async (name) => {
        const chosen = await host.choose(name);
        return (
          chosen &&
          Object.assign(movable(sizes, chosen), {
            move: async () => {
              await Promise.resolve();
              throw new TypeError("Name is not allowed.");
            },
          })
        );
      },
    });
    const own = await files.choose(FILE);
    await own?.place.linkTo("project");
    expect(await files.rename("project", "Con.urahn")).toBeNull();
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
