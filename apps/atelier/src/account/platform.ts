import { META_KEYS, migrate } from "@urahn/core";
import type {
  DatabaseAdapter,
  OpenProject,
  PlatformAccount,
  ProjectRef,
  UrahnPlatform,
} from "@urahn/core";
import type { WebPlatform } from "@urahn/web/platform";

import type { TreesApi } from "./api";
import { partsToSend } from "./parts";
import type { TreeEntry } from "./protocol";
import { openSyncedDatabase } from "./synced-database";
import { readCopy, statementsOf } from "./tree-copy";

const toRef = ({ id, name, updatedAt }: TreeEntry): ProjectRef => ({
  id,
  location: "account",
  name,
  updatedAt,
});

/** Calls `look` whenever the user comes back to this tab. */
const onReturn = (look: () => void): (() => void) => {
  const whenVisible = (): void => {
    if (document.visibilityState === "visible") {
      look();
    }
  };
  document.addEventListener("visibilitychange", whenVisible);
  globalThis.addEventListener("focus", whenVisible);
  return () => {
    document.removeEventListener("visibilitychange", whenVisible);
    globalThis.removeEventListener("focus", whenVisible);
  };
};

/**
 * The web app's platform with an account: new projects go to the server,
 * and those already in this browser stay listed beside them. Photos and
 * documents stay in the browser for now, under the id of the tree.
 */
export const createAccountPlatform = (
  web: WebPlatform,
  api: TreesApi,
  account: PlatformAccount
): UrahnPlatform => {
  const openEmpty = async (): Promise<DatabaseAdapter> =>
    await web.openDatabaseCopy(new Uint8Array());

  const open = async (ref: ProjectRef): Promise<OpenProject> => {
    const listeners = new Set<() => void>();
    const tell = (): void => {
      for (const listener of listeners) {
        listener();
      }
    };
    const { catchUp, db } = await openSyncedDatabase({
      api,
      id: ref.id,
      onReplaced: tell,
      openEmpty,
    });
    let { name } = ref;
    /** The list on other devices shows the name the tree gives itself. */
    const passNameOn = async (): Promise<void> => {
      const { rows } = await db.query({
        params: [META_KEYS.name],
        sql: "SELECT value FROM tree_meta WHERE key = ?",
      });
      const current = rows[0]?.[0];
      if (typeof current === "string" && current && current !== name) {
        await api.rename(ref.id, current);
        name = current;
      }
    };
    const look = async (): Promise<void> => {
      try {
        if (await catchUp()) {
          tell();
        }
      } catch {
        // Not reachable just now: the next save says so if it still is not.
      }
    };
    return {
      changes: (listener) => {
        listeners.add(listener);
        const stop = onReturn(() => {
          void look();
        });
        return () => {
          listeners.delete(listener);
          stop();
        };
      },
      db: {
        ...db,
        batch: async (statements) => {
          await db.batch(statements);
          // The change is stored; a name that lags in a list harms nobody.
          await passNameOn().catch(() => null);
        },
      },
      media: await web.mediaOf(ref.id),
      ref,
    };
  };

  /** Sends a database to the server as a new tree, and opens it there. */
  const send = async (
    name: string,
    local: DatabaseAdapter
  ): Promise<OpenProject> => {
    try {
      const statements = statementsOf(await readCopy(local.query));
      const id = await api.create(name);
      try {
        for (const part of partsToSend(statements)) {
          await api.fill(id, part);
        }
        await api.finish(id);
      } catch (error) {
        await api.remove(id).catch(() => null);
        throw error;
      }
      return await open(toRef({ id, name, updatedAt: Date.now() }));
    } finally {
      await local.close().catch(() => null);
    }
  };

  return {
    account,
    createProject: async (name) => {
      const local = await openEmpty();
      // Here and not on the server, where each step would be a round trip.
      await migrate(local);
      return await send(name, local);
    },
    deleteProject: async (ref) => {
      if (ref.location === "account") {
        await api.remove(ref.id);
      }
      // For a tree of the account: its photos in this browser.
      await web.deleteProject(ref);
    },
    derivatives: web.derivatives,
    files: web.files,
    importProject: async (name, sqlite) =>
      await send(name, await web.openDatabaseCopy(sqlite)),
    kind: "web",
    listProjects: async () => {
      const [stored, here] = await Promise.all([
        api.list(),
        web.listProjects(),
      ]);
      return [...stored.map(toRef), ...here].toSorted(
        (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
      );
    },
    openDatabaseCopy: web.openDatabaseCopy,
    openProject: async (ref) =>
      ref.location === "account" ? await open(ref) : await web.openProject(ref),
    persistence: "account",
    research: web.research,
    storagePersisted: web.storagePersisted,
  };
};
