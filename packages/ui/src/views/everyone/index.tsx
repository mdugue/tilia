import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import type { TreePicture } from "../tree/picture/types";
import { usePicture } from "../tree/picture/use-picture";
import type { PictureSource } from "../tree/picture/use-picture";
import { CLOSEST, FITTING } from "./near";
import { useEveryone } from "./use-everyone";

/** Room around the picture, as a share of its height. */
const HEADROOM = 0.03;
/** Half the room around the person in the centre that a move shows. */
const AROUND = 60;
const MIN_ZOOM = 0.05;
const NO_LINES: ReadonlySet<string> = new Set();

const usePictureOfAll = (rootId: string | null): TreePicture | null => {
  const { t } = useTranslation("graph");
  const everyone = useEveryone();
  return useMemo(() => {
    if (!everyone) {
      return null;
    }
    const { dots, height, person, small, width } = everyone;
    // While nobody is chosen, a tree by face and name is read from its top.
    const [first] = dots;
    const lead = rootId
      ? dots.find(({ personId }) => personId === rootId)
      : small && first;
    return {
      crowd: everyone,
      editing: false,
      kind: "all",
      lines: [],
      parts: [],
      rootId,
      trail: () => NO_LINES,
      view: {
        bounds: {
          bottom: height,
          left: 0,
          right: width,
          top: -height * HEADROOM,
        },
        description: t("canvas.keyboardHint"),
        fitMaxZoom: FITTING / person.next,
        home: lead
          ? {
              bottom: lead.y + AROUND,
              left: lead.x - AROUND,
              right: lead.x + AROUND,
              top: lead.y - AROUND,
            }
          : undefined,
        homeLabel: rootId ? t("canvas.home") : undefined,
        label: t("all.label", { count: dots.length }),
        maxZoom: CLOSEST / person.next,
        minZoom: MIN_ZOOM,
        // Among everybody they are seen from afar first: that is where the
        // way out of their own tree leads.
        startsWhole: !small || rootId !== null,
      },
    };
  }, [everyone, rootId, t]);
};

/**
 * Everybody in the project at once, joined as in the tree: for seeing how
 * large the family is, how its parts hang together and where those who match
 * a search stand. From afar each is a dot, and a press marks them; closer
 * there are faces, then names, and a press opens their tree (`near.ts`).
 */
export const EveryoneSource = ({
  onPicture,
  rootId,
}: PictureSource<string | null>) => {
  const { t } = useTranslation("graph");
  const picture = usePictureOfAll(rootId);
  usePicture(picture, onPicture);
  return picture ? null : (
    <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
      {t("status.computing")}
    </output>
  );
};
