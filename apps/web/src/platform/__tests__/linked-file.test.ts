import { describe, expect, test } from "bun:test";

import { UnsupportedFileTypeError } from "@urahn/core";

import { createLinkedFileAdapter } from "../linked-file";
import type { FileSlot, LinkedFileHost } from "../linked-file";

/** A save dialog that answers at once, and the sizes of its files by name. */
const createHost = (options: { removable: boolean }) => {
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
    remove: options.removable
      ? async () => {
          sizes.delete(name);
          await Promise.resolve();
        }
      : undefined,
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

const FILE = "Vogel.urahn";

describe("a chosen place that is given up", () => {
  test("loses the empty file the dialog left there", async () => {
    const { host, sizes } = createHost({ removable: true });
    const choice = await createLinkedFileAdapter(host).choose(FILE);
    expect(sizes.has(FILE)).toBe(true);

    await choice?.discard();
    expect(sizes.has(FILE)).toBe(false);
  });

  test("keeps a file that holds something", async () => {
    const { host, sizes } = createHost({ removable: true });
    const files = createLinkedFileAdapter(host);
    const choice = await files.choose(FILE);
    await choice?.linkTo("project");
    await files.write(
      "project",
      async () => await Promise.resolve(new Uint8Array(3))
    );

    await choice?.discard();
    expect(sizes.get(FILE)).toBe(3);
  });

  test("leaves the file where the browser cannot remove one", async () => {
    const { host, sizes } = createHost({ removable: false });
    const choice = await createLinkedFileAdapter(host).choose(FILE);

    await choice?.discard();
    expect(sizes.get(FILE)).toBe(0);
  });
});

describe("a file picked to be opened", () => {
  test("is read, and tied to a project as the app's own", async () => {
    const { host, sizes } = createHost({ removable: true });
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

  test("of another kind is refused", () => {
    const { host, sizes } = createHost({ removable: true });
    sizes.set("Foto.jpg", 5);
    const files = createLinkedFileAdapter(host);
    expect(files.pick(["urahn", "ged"])).rejects.toThrow(
      UnsupportedFileTypeError
    );
  });

  test("changed outside is the app's own again once read and tied anew", async () => {
    const { host, sizes } = createHost({ removable: true });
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
