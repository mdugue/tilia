import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import path from "node:path";

// While an edit page is open, its Save is the only thing that writes to
// the project: what a user does there goes through `mutate` into the
// page's draft, and what cannot be part of a draft is refused
// (`storesNow`). A write that takes another way would be stored at once,
// on a page that says nothing is stored yet.
//
// So every way around `mutate` is listed here with the files that may
// take it and why that is safe. A new entry needs a reason of that kind;
// "it is easier" is none.

const repoRoot = path.join(import.meta.dir, "..", "..", "..", "..", "..");
const UI = "packages/ui/src";
const CORE = "packages/core/src";

interface Way {
  /** What the code does, as the failure names it. */
  what: string;
  root: string;
  pattern: RegExp;
  /** Files that may, each with the reason it cannot pass a draft by. */
  allowed: Record<string, string>;
}

const WAYS: Way[] = [
  {
    allowed: {
      "state/app.ts":
        "mutate (joins an open draft), saveDraft, and what storeAtOnce refuses while a draft is open; imports write into a project that was just created",
    },
    pattern: /\b(?:store|requireStore\(\)|storeAtOnce\([^)]*\))\s*\.write\(/u,
    root: UI,
    what: "writes to the store itself",
  },
  {
    allowed: {
      "state/app.ts": "undo, redo and stepHistory ask storeAtOnce",
    },
    pattern: /\.(?:undo|redo)\(\)/u,
    root: UI,
    what: "moves through the change history",
  },
  {
    allowed: {
      "components/edit-session.tsx":
        "the one edit session every address ending in /edit runs",
    },
    pattern: /\b(?:beginDraft|endDraft)\(/u,
    root: UI,
    what: "opens or drops a draft",
  },
  {
    allowed: {
      "components/edit-session.tsx": "Save of an edit session",
      "views/person/edit/index.tsx":
        "Save of the page for a new person, which creates the person with what was added on the page",
    },
    pattern: /\bsaveDraft\(/u,
    root: UI,
    what: "stores a draft",
  },
  {
    allowed: {
      "components/edit-session.tsx": "every edit session",
      "views/person/edit/index.tsx": "the page for a new person",
    },
    pattern: /\buseOpenDraft\(/u,
    root: UI,
    what: "is a page whose writes are a draft",
  },
  {
    allowed: {
      "components/record-page.tsx": "the edit state of every record page",
      "views/tree/edit.tsx": "the edit mode of the tree in all its kinds",
    },
    pattern: /\buseEditSession\(/u,
    root: UI,
    what: "is an edit address (it also needs a row in apps/web/e2e/edit-sessions.test.ts)",
  },
  {
    allowed: {
      "views/media/import.ts":
        "the import of the media register, which has no edit state; files added on a page go through useTakeIn",
    },
    pattern: /\bimportMedia\(/u,
    root: UI,
    what: "imports a file and stores its row at once",
  },
  {
    allowed: {
      "views/media/playback-copy.ts":
        "useTakeIn starts it only when no draft is open, the media register has none",
      "views/media/playback-offer.tsx": "asks storesNow first",
    },
    pattern: /\bcreatePlaybackCopy\(/u,
    root: UI,
    what: "stores a playback copy with its item",
  },
  {
    allowed: {
      "components/record-actions.ts":
        "after a media item was deleted, which asks storesNow first",
      "state/app.ts": "after a draft was dropped, for the files it took in",
    },
    pattern: /\bpruneOrphanMedia\(/u,
    root: UI,
    what: "deletes files no stored media item points to",
  },
  {
    allowed: {
      "state/app.ts": "each of them fills a project that was just created",
    },
    pattern:
      /\b(?:importGedcom|importGedzip|importTiliaArchive|createDemoTree|createLargeDemoTree)\(/u,
    root: UI,
    what: "fills a project from a file or the demo",
  },
  {
    // The list above names the functions of core that write on their own.
    // One that is added in a new file fails here first, and then gets its
    // own entry above.
    allowed: {
      "demo/demo.ts": "createDemoTree",
      "demo/large/tree.ts": "createLargeDemoTree",
      "gedcom/import/index.ts": "importGedcom, importGedzip",
      "media/playback.ts": "createPlaybackCopy",
      "media/service.ts": "importMedia",
    },
    pattern: /\bstore\s*\.write\(/u,
    root: CORE,
    what: "is a function of core that writes on its own",
  },
];

const SOURCE_FILE = /\.tsx?$/u;
const isTest = (file: string): boolean =>
  file.includes("__tests__/") ||
  file.includes("testing/") ||
  file.includes(".test.");

const stripComments = (source: string): string =>
  source.replaceAll(/\/\*[\s\S]*?\*\//gu, "").replaceAll(/^\s*\/\/.*$/gmu, "");

const sources = new Map<string, Promise<Map<string, string>>>();

/** Every production file under a root, by its path from there. */
const readSources = async (root: string): Promise<Map<string, string>> => {
  const absolute = path.join(repoRoot, root);
  const files = new Map<string, string>();
  for (const entry of await readdir(absolute, { recursive: true })) {
    const file = entry.split(path.sep).join("/");
    if (SOURCE_FILE.test(file) && !isTest(file)) {
      const text = await Bun.file(path.join(absolute, entry)).text();
      files.set(file, stripComments(text));
    }
  }
  return files;
};

const sourcesOf = async (root: string): Promise<Map<string, string>> => {
  const known = sources.get(root) ?? readSources(root);
  sources.set(root, known);
  return await known;
};

describe("nothing writes past the draft of an edit page", () => {
  for (const way of WAYS) {
    test(`only listed files: ${way.what}`, async () => {
      const files = await sourcesOf(way.root);
      const found = [...files]
        .filter(([, source]) => way.pattern.test(source))
        .map(([file]) => file)
        .toSorted();
      expect(found).toEqual(Object.keys(way.allowed).toSorted());
    });
  }
});
