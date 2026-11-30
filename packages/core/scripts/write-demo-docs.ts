/**
 * Writes docs/DEMO_FAMILIES.md from the showcase registry and the generated
 * demo trees. Dev-time only:
 *
 *   bun packages/core/scripts/write-demo-docs.ts
 */
import path from "node:path";

import { DEMO_DOCS_PATH, generateDemoDocs } from "../src/demo/docs/generate";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../src/testing";

const target = path.join(import.meta.dir, "..", "..", "..", DEMO_DOCS_PATH);
const markdown = await generateDemoDocs(
  () => createBunSqliteTestAdapter(),
  createMemoryMediaStore
);
await Bun.write(target, markdown);
console.info(`Wrote ${DEMO_DOCS_PATH} (${markdown.length} characters)`);
