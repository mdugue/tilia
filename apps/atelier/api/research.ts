import { handleResearch } from "../server/handler.ts";

/** Vercel Function: the search of Urahn Atelier (Atelier ADR 001). */
export const POST = async (request: Request): Promise<Response> =>
  await handleResearch(request);
