import type { IncomingMessage, ServerResponse } from "node:http";
import { buffer } from "node:stream/consumers";

import type { Plugin } from "vite";

import { handleResearch } from "../server/handler.ts";

const answer = async (
  incoming: IncomingMessage,
  outgoing: ServerResponse
): Promise<void> => {
  const gone = new AbortController();
  outgoing.on("close", () => {
    gone.abort();
  });
  const response = await handleResearch(
    new Request("http://localhost/api/research", {
      body: new Uint8Array(await buffer(incoming)),
      headers: {
        authorization: incoming.headers.authorization ?? "",
        "sec-fetch-site": String(incoming.headers["sec-fetch-site"]),
      },
      method: "POST",
      signal: gone.signal,
    })
  );
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  for await (const chunk of response.body ?? []) {
    outgoing.write(chunk);
  }
  outgoing.end();
};

/**
 * Answers `/api/research` in `vite dev`, where Vercel runs `api/` once
 * published. The key comes from the page, as it does there.
 */
export const researchInDev = (): Plugin => ({
  apply: "serve",
  configureServer: (server) => {
    server.middlewares.use("/api/research", (incoming, outgoing) => {
      void answer(incoming, outgoing);
    });
  },
  name: "urahn-atelier-research",
});
