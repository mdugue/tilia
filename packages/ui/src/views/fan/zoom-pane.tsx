import { Button } from "@ui-sdk/react/button";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.5;
const PERCENT = 100;

const clampZoom = (zoom: number): number =>
  Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

/**
 * Fits its child into the available space at zoom 1 and turns into a
 * scroll container above that, so touch panning works without gesture code.
 */
export const ZoomPane = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation("fan");
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const size = `${zoom * PERCENT}%`;
  return (
    <div className="absolute inset-0">
      <div className="tilia-scroll absolute inset-0 touch-pan-x touch-pan-y">
        <div className="p-2" style={{ height: size, width: size }}>
          {children}
        </div>
      </div>
      <div className="border-border bg-elevated absolute end-3 bottom-3 flex items-center gap-1 rounded-lg border p-1 shadow-sm">
        <Button
          aria-label={t("zoom.out")}
          data-variant="ghost"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => {
            setZoom((current) => clampZoom(current - ZOOM_STEP));
          }}
        >
          <MinusIcon aria-hidden="true" />
        </Button>
        <Button
          className="min-w-12 tabular-nums"
          data-variant="ghost"
          onClick={() => {
            setZoom(MIN_ZOOM);
          }}
        >
          <span className="sr-only">{t("zoom.reset")}</span>
          {Math.round(zoom * PERCENT)}%
        </Button>
        <Button
          aria-label={t("zoom.in")}
          data-variant="ghost"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => {
            setZoom((current) => clampZoom(current + ZOOM_STEP));
          }}
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};
