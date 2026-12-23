import type { Client } from "@libsql/client";
import { betterAuth } from "better-auth";
import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { magicLink } from "better-auth/plugins/magic-link";

import { libsqlDialect } from "./database.ts";

const LINK_MINUTES = 15;
const SECONDS_PER_MINUTE = 60;
const SESSION_DAYS = 30;
const SECONDS_PER_DAY = 86_400;
/** So a page that saves often does not ask for the session each time. */
const SESSION_CACHE_MINUTES = 5;

export interface SignInMail {
  email: string;
  /** The language the page was read in. */
  language: string;
  /** Leads to the page with the button, not straight in: see `linkFor`. */
  link: string;
  minutes: number;
}

export interface AuthConfig {
  client: Client;
  /** The address Atelier is reached at, without a slash at the end. */
  baseUrl: string;
  secret: string;
  /** Who may have an account, in lower case. Nobody else gets a link. */
  invited: ReadonlySet<string>;
  sendMail: (mail: SignInMail) => Promise<void>;
}

export interface SignedIn {
  id: string;
  email: string;
}

export interface Auth {
  /** Answers everything under `/api/auth/`. */
  handler: (request: Request) => Promise<Response>;
  /** Who sends the request; `null` for nobody. */
  signedIn: (request: Request) => Promise<SignedIn | null>;
  /** Makes or completes the tables of Better Auth. */
  prepare: () => Promise<void>;
}

/**
 * The link opens a page with a button, and only the button uses the token
 * up: programs that check the links of a mail would otherwise do it before
 * the reader. After `#` it is in no log of a server either.
 */
export const linkFor = (baseUrl: string, token: string): string =>
  `${baseUrl}/#sign-in=${encodeURIComponent(token)}`;

/** All that Atelier knows of Better Auth is in this file. */
export const createAuth = ({
  baseUrl,
  client,
  invited,
  secret,
  sendMail,
}: AuthConfig): Auth => {
  const isInvited = (email: string): boolean =>
    invited.has(email.toLowerCase());
  const options = {
    advanced: {
      // Vercel sets it itself and drops what a client sends under the name.
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
      useSecureCookies: baseUrl.startsWith("https:"),
    },
    appName: "Urahn Atelier",
    baseURL: baseUrl,
    database: { dialect: libsqlDialect(client), type: "sqlite" },
    databaseHooks: {
      user: {
        create: {
          before: async ({ email }) => await Promise.resolve(isInvited(email)),
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: LINK_MINUTES * SECONDS_PER_MINUTE,
        sendMagicLink: async ({ email, metadata, token }) => {
          // The answer is the same for everyone, so it tells nobody who has
          // an account here.
          if (isInvited(email)) {
            await sendMail({
              email,
              language: String(metadata?.language ?? ""),
              link: linkFor(baseUrl, token),
              minutes: LINK_MINUTES,
            });
          }
        },
        storeToken: "hashed",
      }),
    ],
    // In memory each instance of the function would count for itself.
    rateLimit: { enabled: true, storage: "database" },
    secret,
    session: {
      cookieCache: {
        enabled: true,
        maxAge: SESSION_CACHE_MINUTES * SECONDS_PER_MINUTE,
      },
      expiresIn: SESSION_DAYS * SECONDS_PER_DAY,
    },
    telemetry: { enabled: false },
  } satisfies BetterAuthOptions;
  const auth = betterAuth(options);
  return {
    handler: async (request) => await auth.handler(request),
    prepare: async () => {
      const { runMigrations } = await getMigrations(options);
      await runMigrations();
    },
    signedIn: async ({ headers }) => {
      const session = await auth.api.getSession({ headers });
      // Whoever is no longer invited is out, whatever their cookie says.
      return session && isInvited(session.user.email)
        ? { email: session.user.email, id: session.user.id }
        : null;
    },
  };
};
