import { useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { NO_PICKS } from "./drawn-sheet";
import { MarkArt } from "./mark-art";
import { rulerOn } from "./measure";
import type { SheetData } from "./protocol";
import { sceneOf } from "./scene";
import type { PickArea } from "./scene";
import { artOf } from "./sheet";

/**
 * A poster or card as shapes of the page, where the browser cannot paint in
 * a worker or the worker failed (`DrawnSheet`): slower for a large family,
 * and pressed, searched and written on in the same way.
 */
export const PageSheet = ({
  sheet,
  label,
  className,
  onPicks,
  children,
}: {
  sheet: SheetData;
  label: string;
  className: string;
  /** Told what can be pressed on the sheet. */
  onPicks: (picks: readonly PickArea[]) => void;
  /** Lies over the sheet, in its millimetres. */
  children?: ReactNode;
}) => {
  const { height, width } = sheet;
  const art = useMemo(() => artOf(sheet), [sheet]);
  useLayoutEffect(() => {
    const context = document.createElement("canvas").getContext("2d");
    onPicks(sceneOf(art, rulerOn(context).measure).picks);
    return () => {
      onPicks(NO_PICKS);
    };
  }, [art, onPicks]);
  return (
    <div
      className={`${className} [--canvas-zoom:inherit]`}
      data-slot="poster-drawn"
      style={{ height, position: "relative", width }}
    >
      <svg
        aria-label={label}
        className="block"
        role="img"
        style={{ height, width }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <MarkArt of={art} />
      </svg>
      {children}
    </div>
  );
};
