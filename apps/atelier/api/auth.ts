import { notSetUp } from "../server/accounts/service.ts";
import { accounts } from "../server/accounts/vercel.ts";

/**
 * Vercel Function: signing in and out (Better Auth). `vercel.json` leads
 * everything under `/api/auth/` here and puts the rest of the path into
 * `path`; Better Auth gets the address the browser asked for.
 */
const answer = async (request: Request): Promise<Response> => {
  if (!accounts) {
    return notSetUp();
  }
  const url = new URL(request.url);
  const path = url.searchParams.get("path");
  url.searchParams.delete("path");
  if (path !== null) {
    url.pathname = `/api/auth/${path}`;
  }
  return await accounts.auth(new Request(url, request));
};

export const GET = answer;
export const POST = answer;
