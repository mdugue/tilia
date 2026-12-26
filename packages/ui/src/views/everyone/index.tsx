import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { closestZoom } from "../family/person-size";
import { placedNodes } from "../graph/layout/scene";
import { trailBetween } from "../graph/model/trail";
import { linesOf, partsOf } from "../graph/view/relatives";
import { isPerson, personKey, rectOf } from "../tree/picture/types";
import type { TreePicture } from "../tree/picture/types";
import { usePicture } from "../tree/picture/use-picture";
import type { PictureSource } from "../tree/picture/use-picture";
import type { Everyone } from "./layout";
import { boxScale } from "./near";
import { useEveryone } from "./use-everyone";
import { useWhole } from "./use-whole";
import type { Whole } from "./use-whole";

/** Room around the picture, as a share of its height. */
const HEADROOM = 0.03;
/** Half the room around the person in the centre that a move shows. */
const AROUND = 9;
const NO_LINES: ReadonlySet<string> = new Set();

/** What is said of everybody, however they are drawn. */
const useWords = (rootId: string | null, count: number) => {
  const { t } = useTranslation("graph");
  return useMemo(
    () => ({
      description: t("canvas.keyboardHint"),
      homeLabel: rootId ? t("canvas.home") : undefined,
      label: t("all.label", { count }),
      // Everybody is what this picture is of, however small they are.
      startsWhole: true,
    }),
    [count, rootId, t]
  );
};

/** A small family: the boxes and lines of every tree, with everybody in it. */
const usePictureOfWhole = (
  whole: Whole | null,
  rootId: string | null
): TreePicture | null => {
  const { t } = useTranslation("graph");
  const words = useWords(rootId, whole?.model.persons.length ?? 0);
  return useMemo(() => {
    if (!whole) {
      return null;
    }
    const { layout, model } = whole;
    const root = rootId === null ? null : personKey(rootId);
    const parts = partsOf(placedNodes(model, layout), model, null, {
      focus: t("node.focusSuffix"),
      unnamed: t("common:unnamedPerson"),
    }).map((part) =>
      isPerson(part) && part.key === root ? { ...part, isRoot: true } : part
    );
    const home = parts.find(({ key }) => key === root);
    return {
      editing: false,
      kind: "all",
      lines: linesOf(model, { layout }),
      parts,
      rootId,
      trail: (key) =>
        root === null ? NO_LINES : trailBetween(model, key, root),
      view: {
        ...words,
        bounds: { bottom: layout.height, left: 0, right: layout.width, top: 0 },
        fitMaxZoom: 1,
        home: home && rectOf(home),
        maxZoom: closestZoom(),
      },
    };
  }, [whole, rootId, words, t]);
};

/** A large family: dots, and the boxes of those who are near. */
const usePictureOfCrowd = (
  crowd: Everyone | null,
  rootId: string | null
): TreePicture | null => {
  const words = useWords(rootId, crowd?.dots.length ?? 0);
  return useMemo(() => {
    if (!crowd) {
      return null;
    }
    const { dots, height, width } = crowd;
    const lead = dots.find(({ personId }) => personId === rootId);
    const scale = boxScale(crowd);
    return {
      crowd,
      editing: false,
      kind: "all",
      lines: [],
      parts: [],
      rootId,
      trail: () => NO_LINES,
      view: {
        ...words,
        bounds: {
          bottom: height,
          left: 0,
          right: width,
          top: -height * HEADROOM,
        },
        fitMaxZoom: 1 / scale,
        home: lead
          ? {
              bottom: lead.y + AROUND,
              left: lead.x - AROUND,
              right: lead.x + AROUND,
              top: lead.y - AROUND,
            }
          : undefined,
        maxZoom: closestZoom(scale),
      },
    };
  }, [crowd, rootId, words]);
};

/**
 * Everybody in the project at once, joined as in the tree: for seeing how
 * large the family is, how its parts hang together and where those who match
 * a search stand. A family of up to 150 stands there like the relatives, a
 * larger one as dots that become the same boxes close up (`near.ts`).
 */
export const EveryoneSource = ({
  onPicture,
  rootId,
}: PictureSource<string | null>) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const isPhone = useIsMobile();
  const { failed, whole } = useWhole(snapshot, isPhone);
  const ofWhole = usePictureOfWhole(failed ? null : whole, rootId);
  const ofCrowd = usePictureOfCrowd(useEveryone(failed), rootId);
  const picture = failed ? ofCrowd : ofWhole;
  usePicture(picture, onPicture);
  return picture ? null : (
    <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
      {t("status.computing")}
    </output>
  );
};
