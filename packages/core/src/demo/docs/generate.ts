import type { DatabaseAdapter, MediaStoreAdapter } from "../../ports";
import { openTreeStore } from "../../store/store";
import { createDemoTree } from "../demo";
import { buildLargeDemo, createLargeDemoTree } from "../large/tree";
import { renderDemoDocs } from "./render";

export const DEMO_DOCS_PATH = "docs/DEMO_FAMILIES.md";

/**
 * Generates both demo projects (with media) into throw-away stores and
 * renders `docs/DEMO_FAMILIES.md` from them. The adapters are passed in,
 * because the only ones available outside the apps are the test adapters.
 */
export const generateDemoDocs = async (
  openDatabase: () => DatabaseAdapter,
  openFiles: () => MediaStoreAdapter
): Promise<string> => {
  const smallStore = await openTreeStore(openDatabase());
  await createDemoTree(smallStore, { files: openFiles() });
  const largeStore = await openTreeStore(openDatabase());
  await createLargeDemoTree(largeStore, { files: openFiles() });
  return renderDemoDocs({
    large: await largeStore.snapshot(),
    showcase: buildLargeDemo().showcase,
    small: await smallStore.snapshot(),
  });
};
