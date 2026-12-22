import { describe, expect, test } from "bun:test";
import path from "node:path";

import { readProductionSources } from "@urahn/core/testing";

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
      "state/app.ts":
        "undo, redo and stepHistory ask storeAtOnce; stepRecent stores only without a draft",
      "state/draft-steps.ts":
        "the steps of an open draft, which change what the page shows and store nothing",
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
      "views/media/import.ts":
        "the import of the media register, which has no edit state",
    },
    pattern: /\bsupplyMissingMedia\(/u,
    root: UI,
    what: "hands a file to an item that was waiting for it",
  },
  {
    allowed: {
      "state/app.ts": "splitImportedSurnames asks storeAtOnce",
    },
    pattern: /\bsetSurnamePrefixSplit\(/u,
    root: UI,
    what: "changes how an import read surnames",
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
      /\b(?:importGedcom|importGedzip|importUrahnArchive|createDemoTree|createLargeDemoTree)\(/u,
    root: UI,
    what: "fills a project from a file or the demo",
  },
  {
    allowed: {
      "state/app.ts":
        "exportProject, for a stand standOfExport made, never while a draft is open; it stores only the stand, as no step",
    },
    pattern: /\bkeepStand\(/u,
    root: UI,
    what: "keeps the stand of a file written in full",
  },
  {
    allowed: {
      "state/app.ts":
        "mergeFile asks storeAtOnce first; readToMerge hands in no services, which stores nothing",
    },
    pattern: /\breadIncoming\(/u,
    root: UI,
    what: "stores the files of a GEDZIP to be merged",
  },
  {
    // The list above names the functions of core that write on their own.
    // One that is added in a new file fails here first, and then gets its
    // own entry above.
    allowed: {
      "demo/demo.ts": "createDemoTree",
      "demo/large/tree.ts": "createLargeDemoTree",
      "gedcom/import/index.ts": "importGedcom, importGedzip",
      "gedcom/import/media-files.ts":
        "storeMediaFiles, for importGedzip and readIncoming",
      "media/playback.ts": "createPlaybackCopy",
      "media/service.ts": "importMedia, supplyMissingMedia",
      "store/surname-prefixes.ts": "setSurnamePrefixSplit",
      "tree-merge/remember.ts": "keepStand",
    },
    pattern: /\bstore\s*\.write\(/u,
    root: CORE,
    what: "is a function of core that writes on its own",
  },
];

const sources = new Map<string, Promise<Map<string, string>>>();

const sourcesOf = async (root: string): Promise<Map<string, string>> => {
  const known =
    sources.get(root) ?? readProductionSources(path.join(repoRoot, root));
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
