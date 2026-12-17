import { Button } from "@ui-sdk/react/button";
import { MapPinIcon } from "lucide-react";
import { useState } from "react";

import { geocode } from "../../components/map/geocode";
import type { GeocodeHit } from "../../components/map/geocode";
import { Outbound, OutboundMark } from "../../components/outbound";
import { useLocale, useTranslation } from "../../i18n";

interface CoordinateLookupProps {
  query: string;
  /** A building is looked for among all places, not settlements first. */
  building: boolean;
  onPick: (hit: GeocodeHit) => void;
}

type LookupState =
  | { status: "idle" | "busy" | "failed" }
  | { status: "done"; hits: GeocodeHit[] };

const COORDINATE_DIGITS = 5;

/** The name goes out with the places around it (`query`). */
const PLACE_NAME = ["placeWithParents"] as const;

/** Finds coordinates by the place name; the user picks the right match. */
export const CoordinateLookup = ({
  query,
  building,
  onPick,
}: CoordinateLookupProps) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const [state, setState] = useState<LookupState>({ status: "idle" });
  const search = async () => {
    setState({ status: "busy" });
    try {
      setState({
        hits: await geocode(query, locale, { building }),
        status: "done",
      });
    } catch {
      setState({ status: "failed" });
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Outbound
          host="nominatim.openstreetmap.org"
          how="sends"
          sends={PLACE_NAME}
        >
          <Button
            className="-ms-2"
            data-variant="ghost"
            disabled={query === "" || state.status === "busy"}
            onClick={() => {
              void search();
            }}
          >
            <MapPinIcon aria-hidden="true" />
            {t("geocode.search")}
            <OutboundMark />
          </Button>
        </Outbound>
      </div>
      {state.status === "failed" ? (
        <p className="text-muted-foreground text-sm">{t("geocode.failed")}</p>
      ) : null}
      {state.status === "done" && state.hits.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("geocode.none")}</p>
      ) : null}
      {state.status === "done" && state.hits.length > 0 ? (
        <ul
          aria-label={t("geocode.results")}
          className="border-border flex flex-col rounded-lg border p-1"
        >
          {state.hits.map((hit) => (
            <li key={`${hit.lat}:${hit.lng}:${hit.label}`}>
              <button
                className="hover:bg-muted flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-start text-sm"
                onClick={() => {
                  onPick(hit);
                  setState({ status: "idle" });
                }}
                type="button"
              >
                <span className="min-w-0 flex-1">{hit.label}</span>
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  {hit.lat.toFixed(COORDINATE_DIGITS)},{" "}
                  {hit.lng.toFixed(COORDINATE_DIGITS)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
