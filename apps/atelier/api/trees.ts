import { notSetUp } from "../server/accounts/service.ts";
import { accounts } from "../server/accounts/vercel.ts";

/** Vercel Function: the trees of an account. */
export const POST = async (request: Request): Promise<Response> =>
  accounts ? await accounts.trees(request) : notSetUp();
