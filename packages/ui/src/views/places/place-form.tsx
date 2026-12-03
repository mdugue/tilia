import { Button } from "@ui-sdk/react/button";
import { places } from "@urahn/core";
import type { Place, PlaceType, Tx } from "@urahn/core";
import { ExternalLinkIcon, MapPinIcon } from "lucide-react";
import { useState } from "react";

import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";
import { geocode } from "../../components/map/geocode";
import type { GeocodeHit } from "../../components/map/geocode";
import { i18n, useLocale, useTranslation } from "../../i18n";
import { parseCoordinate } from "./tree";

interface Draft {
  name: string;
  type: PlaceType;
  parentId: string | null;
  lat: string;
  lng: string;
  govId: string;
}

const coordinateText = (value: number | null): string =>
  value === null ? "" : String(value);

const draftOf = (place: Place): Draft => ({
  govId: place.govId ?? "",
  lat: coordinateText(place.lat),
  lng: coordinateText(place.lng),
  name: place.name,
  parentId: place.parentId,
  type: place.type,
});

export const ExternalLink = ({
  href,
  label,
}: {
  href: string;
  label: string;
}) => (
  <a
    className="text-primary inline-flex items-center gap-1 text-xs no-underline hover:underline"
    href={href}
    rel="noopener noreferrer"
    target="_blank"
  >
    <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
    {label}
  </a>
);

interface CoordinateLookupProps {
  query: string;
  onPick: (hit: GeocodeHit) => void;
}

type LookupState =
  | { status: "idle" | "busy" | "failed" }
  | { status: "done"; hits: GeocodeHit[] };

const COORDINATE_DIGITS = 5;

/** Finds coordinates by the place name; the user picks the right match. */
export const CoordinateLookup = ({ query, onPick }: CoordinateLookupProps) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const [state, setState] = useState<LookupState>({ status: "idle" });
  const search = async () => {
    setState({ status: "busy" });
    try {
      setState({ hits: await geocode(query, locale), status: "done" });
    } catch {
      setState({ status: "failed" });
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
        </Button>
        <span className="text-muted-foreground text-xs">
          {t("geocode.hint")}
        </span>
      </div>
      {state.status === "failed" ? (
        <p className="text-destructive text-sm">{t("geocode.failed")}</p>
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

const PLACE_DRAFT = {
  draftOf,
  write: (tx: Tx, place: Place, draft: Draft) => {
    const lat = parseCoordinate(draft.lat, "lat");
    const lng = parseCoordinate(draft.lng, "lng");
    if (!lat.ok) {
      throw new Error(i18n.t("places:fields.latInvalid"));
    }
    if (!lng.ok) {
      throw new Error(i18n.t("places:fields.lngInvalid"));
    }
    tx.update(places, place.id, {
      govId: draft.govId.trim() || null,
      lat: lat.value,
      lng: lng.value,
      name: draft.name.trim(),
      parentId: draft.parentId,
      type: draft.type,
    });
  },
};

export type PlaceDraft = Draft;

/** The fields of a place while its page is being edited. */
export const usePlaceDraft = (
  place: Place,
  editing: boolean
): DraftState<Draft> => useDraft(place, PLACE_DRAFT, editing);
