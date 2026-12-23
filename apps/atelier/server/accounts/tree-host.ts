import type { Client } from "@libsql/client";

import { serverDatabase } from "./database.ts";
import type { ServerDatabase } from "./database.ts";

/** Where the databases of the trees are: one for each tree. */
export interface TreeHost {
  /** Makes an empty database and says where it is. */
  create: (treeId: string) => Promise<string>;
  open: (url: string) => ServerDatabase;
  remove: (treeId: string) => Promise<void>;
}

export interface TursoConfig {
  organization: string;
  /** The group new databases are made in; it decides where they lie. */
  group: string;
  /** Makes and deletes databases (Platform API). */
  apiToken: string;
  /** Opens every database of the group. */
  groupToken: string;
  clientFor: (url: string, authToken: string) => Client;
  request?: (url: string, init: RequestInit) => Promise<Response>;
}

const NOT_FOUND = 404;

const hostnameOf = (answer: unknown): string | null => {
  if (
    typeof answer === "object" &&
    answer !== null &&
    "database" in answer &&
    typeof answer.database === "object" &&
    answer.database !== null &&
    "Hostname" in answer.database &&
    typeof answer.database.Hostname === "string"
  ) {
    return answer.database.Hostname;
  }
  return null;
};

const nameOf = (treeId: string): string => `tree-${treeId}`;

/** Databases at Turso Cloud, made through its Platform API. */
export const tursoHost = ({
  apiToken,
  clientFor,
  group,
  groupToken,
  organization,
  request = fetch,
}: TursoConfig): TreeHost => {
  const base = `https://api.turso.tech/v1/organizations/${encodeURIComponent(organization)}/databases`;
  const headers = {
    Authorization: `Bearer ${apiToken}`,
    "Content-Type": "application/json",
  };
  return {
    create: async (treeId) => {
      const response = await request(base, {
        body: JSON.stringify({ group, name: nameOf(treeId) }),
        headers,
        method: "POST",
      });
      if (!response.ok) {
        throw new Error(`Turso made no database: status ${response.status}.`);
      }
      const hostname = hostnameOf(await response.json());
      if (!hostname) {
        throw new Error("Turso did not say where the new database is.");
      }
      return `libsql://${hostname}`;
    },
    open: (url) => serverDatabase(clientFor(url, groupToken)),
    remove: async (treeId) => {
      const response = await request(`${base}/${nameOf(treeId)}`, {
        headers,
        method: "DELETE",
      });
      if (!(response.ok || response.status === NOT_FOUND)) {
        throw new Error(`Turso deleted nothing: status ${response.status}.`);
      }
    },
  };
};
