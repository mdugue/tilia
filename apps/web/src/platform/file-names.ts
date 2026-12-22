import { STORAGE_KEYS } from "@urahn/ui/storage-keys";

/**
 * The names of the files the app has written on this computer, whether or
 * not a project is still kept in them. Where they lie, a browser does not
 * tell, and it would replace one without a question when another file is
 * given its name.
 */
export interface FileNames {
  add: (name: string) => unknown;
  delete: (name: string) => unknown;
  has: (name: string) => boolean;
}

const read = (): Set<string> => {
  try {
    const names: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.fileNames) ?? "[]"
    );
    return new Set(
      Array.isArray(names)
        ? names.filter((name) => typeof name === "string")
        : []
    );
  } catch {
    // Blocked or damaged: nothing is known then.
    return new Set();
  }
};

const change = (work: (names: Set<string>) => void): void => {
  const names = read();
  work(names);
  try {
    localStorage.setItem(STORAGE_KEYS.fileNames, JSON.stringify([...names]));
  } catch {
    // Blocked or full: the file itself is written all the same.
  }
};

/** Kept between visits, and the same in every tab. */
export const storedFileNames: FileNames = {
  add: (name: string): void => {
    change((names) => {
      names.add(name);
    });
  },
  delete: (name: string): void => {
    change((names) => {
      names.delete(name);
    });
  },
  has: (name: string): boolean => read().has(name),
};
