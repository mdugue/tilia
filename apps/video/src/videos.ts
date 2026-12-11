// Every tutorial, in the order they are meant to be watched. The
// compositions, the recordings and the scripts beside them are named by
// their `id`.
import { ADD_RELATIVES } from "./add-relatives";
import { BACKUP } from "./backup";
import { KINSHIP } from "./kinship";
import { NAME_VIDEO } from "./name";
import { OPEN_GEDCOM } from "./open-gedcom";
import type { Lang } from "./parts/lang";
import type { Line } from "./parts/timing";
import type { Tutorial } from "./parts/tutorial";
import { plan } from "./parts/tutorial";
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

/** What a video says, for its voice and its subtitles. */
export interface Spoken {
  id: string;
  lines: Line[];
}

/** The lines of `--video <id>`: a tutorial, or the video about the name. */
export const spokenFromArgs = (args: string[], lang: Lang): Spoken => {
  const id = args.includes("--video")
    ? args[args.indexOf("--video") + 1]
    : undefined;
  if (id === NAME_VIDEO.id) {
    if (lang !== "en") {
      throw new Error("The video about the name is made in English only.");
    }
    return NAME_VIDEO;
  }
  const tutorial = tutorialFromArgs(args);
  return { id: tutorial.id, lines: plan(tutorial, lang).lines };
};
