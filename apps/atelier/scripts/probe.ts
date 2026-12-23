// Asks the real sources, to see that they still answer as the adapters
// expect. Reads only, costs nothing:
//   bun run --filter @urahn/atelier probe Clemens 1835
import { createWikiTree } from "../server/wikitree.ts";

const [surname = "Clemens", year = "1835"] = process.argv.slice(2);
const wikiTree = createWikiTree();
const hits = await wikiTree.search({ birthYear: Number(year), surname });
process.stdout.write(`${hits.length} hits for ${surname}, ${year}\n`);
const [first] = hits;
if (first) {
  const record = await wikiTree.read(first.id);
  process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
}
