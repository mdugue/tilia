import { useMemo } from "react";

import { missingParent } from "../../components/editors/family-plan";
import { TermHint } from "../../components/term-hint";
import { useTranslation } from "../../i18n";
import { openSlot } from "../tree/edit";
import { EmptyPlace } from "../tree/picture/empty-place";
import { usePicture } from "../tree/picture/use-picture";
import type { PictureSource } from "../tree/picture/use-picture";
import { ImplexLegend } from "./implex-legend";
import { computeFanLayout } from "./layout/fan";
import { computePedigreeLayout } from "./layout/pedigree";
import { chartPicture, fanDrawing, pedigreeDrawing } from "./picture";
import type { ChartMode } from "./reach";
import { buildFanScene } from "./scene/fan-scene";
import { useChart } from "./use-chart";

/**
 * The ancestors, as a fan or upright in couples, with everyone who is known. What is
 * too small to be read is a field in the person's colour; closer there are
 * names, and closer still faces and whole names.
 */
export const ChartSource = ({
  mode,
  onPicture,
  rootId,
}: PictureSource & { mode: ChartMode }) => {
  const { t } = useTranslation("fan");
  const { t: tg } = useTranslation("graph");
  const { families, generations, implex, labels, noteOf, places, slots } =
    useChart({ mode, rootId });
  const drawing = useMemo(() => {
    if (mode === "fan") {
      const layout = computeFanLayout(slots, generations);
      return fanDrawing(buildFanScene(layout, labels, places), slots, labels);
    }
    return pedigreeDrawing(
      computePedigreeLayout(slots, generations, places),
      slots,
      labels,
      families,
      places
        ? (key, childId, label) => (
            <EmptyPlace
              label={label}
              onFill={() => {
                openSlot(missingParent(childId));
              }}
              value={key}
              word={tg("slot.parent")}
            />
          )
        : null
    );
  }, [mode, slots, families, generations, labels, places, tg]);
  const picture = useMemo(
    () =>
      chartPicture(
        drawing,
        rootId,
        places,
        labels,
        noteOf,
        tg("canvas.home"),
        // Pedigree collapse is the exception; it is only shown where it occurs.
        implex.summary.known > implex.summary.distinct ? (
          <>
            <div className="flex items-center text-sm font-medium">
              {t("implex.title")}
              <TermHint term="ahnenschwund" />
            </div>
            <ImplexLegend stats={implex.stats} summary={implex.summary} />
          </>
        ) : null
      ),
    [drawing, implex, labels, noteOf, places, rootId, t, tg]
  );
  usePicture(picture, onPicture);
  return null;
};
