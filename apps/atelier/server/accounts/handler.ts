import { z } from "zod";

import { STATUS } from "../../src/account/protocol.ts";
import type { TreesRequest } from "../../src/account/protocol.ts";
import { isFromOurPage } from "../our-page.ts";
import type { Auth } from "./auth.ts";
import { TreeRefusedError } from "./refusal.ts";
import type { TreeRefusal } from "./refusal.ts";
import type { Trees } from "./trees.ts";

const MAX_NAME = 300;
/** Unpacked; the platform limits what arrives packed. */
const MAX_BYTES = 256 * 1024 * 1024;

const id = z.uuid();
const name = z.string().max(MAX_NAME);
const statements = z.array(
  z.object({
    params: z
      .array(z.union([z.string(), z.number(), z.null()]))
      .readonly()
      .optional(),
    sql: z.string(),
  })
);
const requestSchema: z.ZodType<TreesRequest> = z.discriminatedUnion("op", [
  z.object({ op: z.literal("list") }),
  z.object({ name, op: z.literal("create") }),
  z.object({ id, op: z.literal("fill"), statements }),
  z.object({ id, op: z.literal("finish") }),
  z.object({ id, op: z.literal("read") }),
  z.object({ id, op: z.literal("revision") }),
  z.object({
    id,
    op: z.literal("write"),
    revision: z.number().int(),
    staged: z.uuid().optional(),
    statements,
  }),
  z.object({
    id,
    key: z.uuid(),
    op: z.literal("stage"),
    part: z.number().int(),
    statements,
  }),
  z.object({ id, name, op: z.literal("rename") }),
  z.object({ id, op: z.literal("remove") }),
]);

/** Unpacks a body, and gives up on one that swells beyond all measure. */
const unpack = async (body: ReadableStream<Uint8Array>): Promise<string> => {
  let bytes = 0;
  const measured = body
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM types want a narrower buffer than streams give
    .pipeThrough(new DecompressionStream("gzip") as TransformStream)
    .pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform: (chunk, controller) => {
          bytes += chunk.byteLength;
          if (bytes > MAX_BYTES) {
            controller.error(new Error("The request is too large."));
            return;
          }
          controller.enqueue(chunk);
        },
      })
    );
  return await new Response(measured).text();
};

const requestOf = async ({ body }: Request): Promise<TreesRequest | null> => {
  if (!body) {
    return null;
  }
  try {
    return requestSchema.safeParse(JSON.parse(await unpack(body))).data ?? null;
  } catch {
    return null;
  }
};

/** Packed here: a whole tree is far beyond what a function may send plain. */
const packed = (answer: unknown): Response =>
  new Response(
    new Blob([JSON.stringify(answer)])
      .stream()
      .pipeThrough(new CompressionStream("gzip")),
    {
      headers: {
        "Cache-Control": "no-store",
        "Content-Encoding": "gzip",
        "Content-Type": "application/json; charset=utf-8",
      },
    }
  );

const answerTo = async (
  trees: Trees,
  ownerId: string,
  request: TreesRequest
): Promise<unknown> => {
  switch (request.op) {
    case "list": {
      return await trees.list(ownerId);
    }
    case "create": {
      return { id: await trees.create(ownerId, request.name) };
    }
    case "fill": {
      await trees.fill(ownerId, request.id, request.statements);
      return null;
    }
    case "finish": {
      await trees.finish(ownerId, request.id);
      return null;
    }
    case "read": {
      return await trees.read(ownerId, request.id);
    }
    case "revision": {
      return { revision: await trees.revision(ownerId, request.id) };
    }
    case "stage": {
      await trees.stage(ownerId, request);
      return null;
    }
    case "write": {
      return { revision: await trees.write(ownerId, request) };
    }
    case "rename": {
      await trees.rename(ownerId, request.id, request.name);
      return null;
    }
    case "remove": {
      await trees.remove(ownerId, request.id);
      return null;
    }
    default: {
      throw new Error("Unknown request.");
    }
  }
};

const FORBIDDEN = 403;
const BAD_REQUEST = 400;
const FAILED = 500;

const STATUS_OF: Record<TreeRefusal, number> = {
  "changed-elsewhere": STATUS.changedElsewhere,
  "not-allowed": BAD_REQUEST,
  "not-found": STATUS.notFound,
};

const statusOf = (error: unknown): number =>
  error instanceof TreeRefusedError ? STATUS_OF[error.refusal] : FAILED;

const refuse = (status: number): Response => new Response(null, { status });

/** Answers `/api/trees`: everything the browser does with stored trees. */
export const handleTrees = async (
  request: Request,
  { auth, trees }: { auth: Auth; trees: Trees }
): Promise<Response> => {
  if (!isFromOurPage(request)) {
    return refuse(FORBIDDEN);
  }
  const account = await auth.signedIn(request);
  if (!account) {
    return refuse(STATUS.signedOut);
  }
  const wanted = await requestOf(request);
  if (!wanted) {
    return refuse(BAD_REQUEST);
  }
  try {
    return packed(await answerTo(trees, account.id, wanted));
  } catch (error) {
    const status = statusOf(error);
    if (status === FAILED) {
      // The name says enough; the message may quote what is in the tree.
      console.error(
        `trees ${wanted.op} failed:`,
        error instanceof Error ? error.name : "unknown"
      );
    }
    return refuse(status);
  }
};
