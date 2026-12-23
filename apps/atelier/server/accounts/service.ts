import type { Client } from "@libsql/client";

import { STATUS } from "../../src/account/protocol.ts";
import { createAuth } from "./auth.ts";
import type { Auth, AuthConfig } from "./auth.ts";
import { serverDatabase } from "./database.ts";
import { handleTrees } from "./handler.ts";
import { resendMailer } from "./mail.ts";
import { tursoHost } from "./tree-host.ts";
import type { TreeHost } from "./tree-host.ts";
import { createTrees } from "./trees.ts";
import type { Trees } from "./trees.ts";

export interface AccountsConfig extends AuthConfig {
  host: TreeHost;
}

export interface Accounts {
  auth: (request: Request) => Promise<Response>;
  trees: (request: Request) => Promise<Response>;
}

/**
 * The accounts and their trees. The tables are made or completed on the
 * first request of each instance; an instance whose first try failed tries
 * again.
 */
export const createAccounts = ({
  host,
  ...config
}: AccountsConfig): Accounts => {
  const auth: Auth = createAuth(config);
  const trees: Trees = createTrees(serverDatabase(config.client), host);
  let ready: Promise<void> | null = null;
  const prepare = async (): Promise<void> => {
    ready ??= (async () => {
      await auth.prepare();
      await trees.prepare();
    })();
    try {
      await ready;
    } catch (error) {
      ready = null;
      throw error;
    }
  };
  return {
    auth: async (request) => {
      await prepare();
      return await auth.handler(request);
    },
    trees: async (request) => {
      await prepare();
      return await handleTrees(request, { auth, trees });
    },
  };
};

type Environment = Record<string, string | undefined>;

/** Where this deployment is reached: production by its name, a preview by its branch. */
const baseUrlOf = (env: Environment): string | undefined => {
  const host =
    env.VERCEL_ENV === "production"
      ? env.VERCEL_PROJECT_PRODUCTION_URL
      : env.VERCEL_BRANCH_URL;
  return env.ATELIER_URL || (host ? `https://${host}` : undefined);
};

export const invitedFrom = (list: string): Set<string> =>
  new Set(
    list
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );

/**
 * The accounts as the settings of the Vercel project describe them; `null`
 * while any of them is missing. Atelier then works without accounts.
 */
export const accountsFrom = (
  env: Environment,
  clientFor: (url: string, authToken: string) => Client
): Accounts | null => {
  const baseUrl = baseUrlOf(env);
  const {
    ATELIER_INVITED: invited,
    ATELIER_MAIL_FROM: from,
    BETTER_AUTH_SECRET: secret,
    RESEND_API_KEY: apiKey,
    TURSO_ACCOUNTS_URL: accountsUrl,
    TURSO_API_TOKEN: apiToken,
    TURSO_GROUP: group,
    TURSO_GROUP_TOKEN: groupToken,
    TURSO_ORGANIZATION: organization,
  } = env;
  if (!(
    accountsUrl &&
    apiKey &&
    apiToken &&
    baseUrl &&
    from &&
    group &&
    groupToken &&
    invited &&
    organization &&
    secret
  )) {
    return null;
  }
  return createAccounts({
    baseUrl,
    client: clientFor(accountsUrl, groupToken),
    host: tursoHost({ apiToken, clientFor, group, groupToken, organization }),
    invited: invitedFrom(invited),
    secret,
    sendMail: resendMailer({ apiKey, from }),
  });
};

/** What a deployment without accounts answers. */
export const notSetUp = (): Response =>
  new Response(null, { status: STATUS.notSetUp });
