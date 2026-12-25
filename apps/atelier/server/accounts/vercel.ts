import { createClient } from "@libsql/client/web";

import { accountsFrom } from "./service.ts";

/** The accounts of this deployment, once for each instance of a function. */
export const accounts = accountsFrom(process.env, (url, authToken) =>
  createClient({ authToken, url })
);
