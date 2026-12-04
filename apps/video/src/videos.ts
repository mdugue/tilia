// Every tutorial, in the order they are meant to be watched. The
// compositions, the recordings and the scripts beside them are named by
// their `id`.
import { ADD_RELATIVES } from "./add-relatives";
import { BACKUP } from "./backup";
import { KINSHIP } from "./kinship";
import { OPEN_GEDCOM } from "./open-gedcom";
import type { Tutorial } from "./parts/tutorial";
import { VIEWS } from "./views";

export const TUTORIALS: readonly Tutorial[] = [
  OPEN_GEDCOM,
  ADD_RELATIVES,
  KINSHIP,
  BACKUP,
  VIEWS,
];

/** `--video <id>` on the command line, else the first tutorial. */
export const tutorialFromArgs = (args: string[]): Tutorial => {
  const id = args.includes("--video")
    ? args[args.indexOf("--video") + 1]
    : undefined;
  const found =
    id === undefined
      ? TUTORIALS[0]
      : TUTORIALS.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(
      `--video takes one of ${TUTORIALS.map((entry) => entry.id).join(", ")}.`
    );
  }
  return found;
};
