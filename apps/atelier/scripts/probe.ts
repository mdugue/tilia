// Asks the real sources, to see that they still answer as the adapters
// expect. Reads only, costs nothing:
//   bun run --filter @urahn/atelier probe Schumann 1810
import { createArchives } from "../server/archives.ts";
import { createNewspapers } from "../server/newspapers.ts";
import { createWikiTree } from "../server/wikitree.ts";

const [surname = "Schumann", year = "1810"] = process.argv.slice(2);
const say = (text: string) => process.stdout.write(`${text}\n`);

const wikiTree = createWikiTree();
const hits = await wikiTree.search({ birthYear: Number(year), surname });
say(`WikiTree: ${hits.length} hits for ${surname}, ${year}`);
const [first] = hits;
if (first) {
  say(JSON.stringify(await wikiTree.read(first.id), null, 2));
}

const newspapers = createNewspapers();
const { passages, total } = await newspapers.search({
  fromYear: Number(year),
  surname,
});
say(`Newspapers: ${total} pages for ${surname} from ${year}`);
const [page] = passages;
if (page) {
  say(JSON.stringify(await newspapers.read(page.id, surname), null, 2));
}

const archives = createArchives();
const files = await archives.search({ fromYear: Number(year), surname });
say(`Archives: ${files.total} files for ${surname} from ${year}`);
const [file] = files.passages;
if (file) {
  say(JSON.stringify(await archives.read(file.id, surname), null, 2));
}
