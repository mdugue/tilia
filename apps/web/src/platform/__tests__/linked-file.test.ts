import { describe, expect, test } from "bun:test";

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
      return await Promise.resolve({ lastModified: 1, size });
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
