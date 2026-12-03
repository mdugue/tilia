import { execFileSync } from "node:child_process";
import { readdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";

/*
 * The licence notices of everything an app ships: the packages its bundle
 * is built from and, for the desktop app, the crates of its Rust shell. Most
 * of these licences (MIT, BSD, Apache 2.0, ISC) ask that their text travels
 * with the software, so the build writes them into `licenses.txt`, and the
 * settings page shows that file.
 */

export interface LicenseOptions {
  /** Folder of the app whose `dependencies` are followed. */
  appFolder: string;
  /** `Cargo.toml` of a Rust shell that is part of the app. */
  cargoManifest?: string;
}

interface Notice {
  name: string;
  version: string;
  license: string;
  text: string;
}

/** Our own packages: followed for what they need, not listed. */
const OWN = /^(?:@urahn\/|tree-utile$)/u;
const LICENSE_FILE = /^(?:licen[cs]e|copying|notice)/iu;
const RULE = "-".repeat(72);
const UNKNOWN = "not stated";

const CARGO_OUTPUT_LIMIT = 256 * 1024 * 1024;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

const readJson = async (file: string): Promise<Record<string, unknown>> => {
  const parsed: unknown = JSON.parse(await readFile(file, "utf-8"));
  if (!isRecord(parsed)) {
    throw new Error(`${file} is not a JSON object`);
  }
  return parsed;
};

/** The texts of the licence files in a folder, one after the other. */
const licenseTextIn = async (folder: string): Promise<string> => {
  const names = await readdir(folder);
  const files = names.filter((name) => LICENSE_FILE.test(name)).toSorted();
  const texts = await Promise.all(
    files.map(async (name) => {
      try {
        const text = await readFile(path.join(folder, name), "utf-8");
        return text.trim();
      } catch {
        // A folder named like a licence file: nothing to read.
        return "";
      }
    })
  );
  return texts.filter((text) => text !== "").join("\n\n");
};

/** Where `name` is installed for a package in `folder`, the way Node looks. */
const resolvePackage = async (
  name: string,
  folder: string
): Promise<string | null> => {
  let current = folder;
  for (;;) {
    const candidate = path.join(current, "node_modules", name);
    try {
      return await realpath(candidate);
    } catch {
      const parent = path.dirname(current);
      if (parent === current) {
        return null;
      }
      current = parent;
    }
  }
};

const licenseOf = (manifest: Record<string, unknown>): string => {
  const { license } = manifest;
  if (isRecord(license)) {
    return textOf(license.type) || UNKNOWN;
  }
  return textOf(license) || UNKNOWN;
};

/** Every package the app needs at run time, found through `dependencies`. */
const packageNotices = async (appFolder: string): Promise<Notice[]> => {
  const notices = new Map<string, Notice>();
  const seen = new Set<string>();
  const queue = [await realpath(appFolder)];
  while (queue.length > 0) {
    const folder = queue.pop();
    if (folder === undefined || seen.has(folder)) {
      continue;
    }
    seen.add(folder);
    const manifest = await readJson(path.join(folder, "package.json"));
    const name = textOf(manifest.name);
    const version = textOf(manifest.version);
    if (seen.size > 1 && !OWN.test(name)) {
      notices.set(`${name}@${version}`, {
        license: licenseOf(manifest),
        name,
        text: await licenseTextIn(folder),
        version,
      });
    }
    const needs = isRecord(manifest.dependencies) ? manifest.dependencies : {};
    const found = await Promise.all(
      Object.keys(needs).map(
        async (dependency) => await resolvePackage(dependency, folder)
      )
    );
    for (const dependency of found) {
      if (dependency !== null) {
        queue.push(dependency);
      }
    }
  }
  return [...notices.values()];
};

/** Every crate the Rust shell is built from, as `cargo metadata` lists them. */
const crateNotices = async (manifestPath: string): Promise<Notice[]> => {
  const stdout = execFileSync(
    "cargo",
    ["metadata", "--format-version", "1", "--manifest-path", manifestPath],
    { encoding: "utf-8", maxBuffer: CARGO_OUTPUT_LIMIT }
  );
  const metadata: unknown = JSON.parse(stdout);
  if (!isRecord(metadata) || !Array.isArray(metadata.packages)) {
    throw new Error("cargo metadata did not list any packages");
  }
  const crates = metadata.packages.filter(
    (entry): entry is Record<string, unknown> =>
      // A crate without a source is one of the workspace: our own code.
      isRecord(entry) && entry.source !== null
  );
  return await Promise.all(
    crates.map(async (crate) => ({
      license: textOf(crate.license) || UNKNOWN,
      name: textOf(crate.name),
      text: await licenseTextIn(path.dirname(textOf(crate.manifest_path))),
      version: textOf(crate.version),
    }))
  );
};

const byName = (first: Notice, second: Notice): number =>
  first.name.localeCompare(second.name, "en") ||
  first.version.localeCompare(second.version, "en");

/**
 * One block per licence text, headed by everything that carries it: many
 * packages come with the very same file, and it is printed once.
 */
const blocksOf = (notices: readonly Notice[]): string[] => {
  const groups = new Map<string, Notice[]>();
  for (const notice of notices.toSorted(byName)) {
    const key = notice.text === "" ? `license:${notice.license}` : notice.text;
    const group = groups.get(key);
    if (group) {
      group.push(notice);
    } else {
      groups.set(key, [notice]);
    }
  }
  return [...groups.values()].map((group) => {
    const [first] = group;
    const heads = group.map(
      (notice) => `${notice.name} ${notice.version} (${notice.license})`
    );
    const text =
      first === undefined || first.text === ""
        ? "This package comes without a licence file. Its licence is named above."
        : first.text;
    return `${heads.join("\n")}\n\n${text}`;
  });
};

/** The whole text of `licenses.txt`. */
export const licenseNotices = async (
  options: LicenseOptions
): Promise<string> => {
  const [packages, crates] = await Promise.all([
    packageNotices(options.appFolder),
    options.cargoManifest === undefined
      ? []
      : crateNotices(options.cargoManifest),
  ]);
  const intro =
    "Urahn is built with the software below. Each block names the packages and the licence they come under, followed by their licence text.";
  return `${[intro, ...blocksOf([...packages, ...crates])].join(`\n\n${RULE}\n\n`)}\n`;
};

export const LICENSES_FILE = "licenses.txt";

/**
 * A Vite plugin that puts `licenses.txt` next to the built app. It is
 * described by its shape, so this package does not need Vite to say it.
 */
export const licensesPlugin = (options: LicenseOptions) => ({
  apply: "build" as const,
  async generateBundle(this: {
    emitFile: (file: {
      type: "asset";
      fileName: string;
      source: string;
    }) => unknown;
  }): Promise<void> {
    this.emitFile({
      fileName: LICENSES_FILE,
      source: await licenseNotices(options),
      type: "asset",
    });
  },
  name: "urahn-licenses",
});
