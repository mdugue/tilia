import { PLACE_TYPES, placeLabel, places } from "@tilia/core";
import type { Place, PlaceType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { ExternalLinkIcon, MapPinIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { SelectField, TextField } from "../../components/data-table/toolbar";
import { geocode } from "../../components/map/geocode";
import type { GeocodeHit } from "../../components/map/geocode";
import { PlacePicker } from "../../components/pickers";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { parseCoordinate, placeWithDescendants } from "./tree";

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

const isSame = (a: Draft, b: Draft): boolean =>
  a.name.trim() === b.name.trim() &&
  a.type === b.type &&
  a.parentId === b.parentId &&
  a.lat.trim() === b.lat.trim() &&
  a.lng.trim() === b.lng.trim() &&
  a.govId.trim() === b.govId.trim();

interface CoordinateFieldProps {
  label: string;
  error: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}

const CoordinateField = ({
  label,
  error,
  value,
  invalid,
  onChange,
}: CoordinateFieldProps) => (
  <Field invalid={invalid ? true : undefined}>
    <FieldLabel>{label}</FieldLabel>
    <Input
      autoComplete="off"
      inputMode="decimal"
      onValueChange={(next: string) => {
        onChange(next);
      }}
      value={value}
    />
    {invalid ? <FieldError match>{error}</FieldError> : null}
  </Field>
);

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
const CoordinateLookup = ({ query, onPick }: CoordinateLookupProps) => {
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

export interface PlaceDraftState {
  draft: Draft;
  patch: (changes: Partial<Draft>) => void;
  dirty: boolean;
  valid: boolean;
  /** Stores the draft; resolves to true once it is written. */
  save: () => Promise<boolean>;
}

/** The draft behind the edit page of a place. */
export const usePlaceDraft = (place: Place): PlaceDraftState => {
  const { t } = useTranslation("places");
  const saved = useMemo(() => draftOf(place), [place]);
  const [draft, setDraft] = useState(saved);
  const lat = parseCoordinate(draft.lat, "lat");
  const lng = parseCoordinate(draft.lng, "lng");
  const valid = lat.ok && lng.ok && draft.name.trim() !== "";
  const save = async (): Promise<boolean> => {
    if (!(lat.ok && lng.ok && valid)) {
      return false;
    }
    return (
      (await run(
        async () => {
          await mutate((tx) => {
            tx.update(places, place.id, {
              govId: draft.govId.trim() || null,
              lat: lat.value,
              lng: lng.value,
              name: draft.name.trim(),
              parentId: draft.parentId,
              type: draft.type,
            });
          });
          return true;
        },
        { success: t("common:feedback.saved") }
      )) === true
    );
  };
  return {
    dirty: !isSame(draft, saved),
    draft,
    patch: (changes) => {
      setDraft((current) => ({ ...current, ...changes }));
    },
    save,
    valid,
  };
};

interface PlaceFieldsProps extends Pick<PlaceDraftState, "draft" | "patch"> {
  place: Place;
}

/** Core data of a place, bound to a draft. */
export const PlaceFields = ({ place, draft, patch }: PlaceFieldsProps) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const excluded = useMemo(
    () => [...placeWithDescendants(snapshot, place.id)],
    [snapshot, place.id]
  );
  const lat = parseCoordinate(draft.lat, "lat");
  const lng = parseCoordinate(draft.lng, "lng");

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          autoFocus
          label={t("fields.name")}
          onChange={(name) => {
            patch({ name });
          }}
          required
          value={draft.name}
        />
        <SelectField
          label={t("fields.type")}
          onChange={(type) => {
            patch({ type });
          }}
          options={PLACE_TYPES.map((type) => ({
            label: t(`domain:placeType.${type}`),
            value: type,
          }))}
          value={draft.type}
        />
      </div>
      <PlacePicker
        exclude={excluded}
        label={t("fields.parent")}
        onChange={(parentId) => {
          patch({ parentId });
        }}
        placeholder={t("fields.parentNone")}
        value={draft.parentId}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <CoordinateField
          error={t("fields.latInvalid")}
          invalid={!lat.ok}
          label={t("fields.lat")}
          onChange={(value) => {
            patch({ lat: value });
          }}
          value={draft.lat}
        />
        <CoordinateField
          error={t("fields.lngInvalid")}
          invalid={!lng.ok}
          label={t("fields.lng")}
          onChange={(value) => {
            patch({ lng: value });
          }}
          value={draft.lng}
        />
        <TextField
          label={t("fields.govId")}
          onChange={(govId) => {
            patch({ govId });
          }}
          value={draft.govId}
        />
      </div>
      <CoordinateLookup
        onPick={(hit) => {
          patch({ lat: String(hit.lat), lng: String(hit.lng) });
        }}
        query={[draft.name.trim(), placeLabel(snapshot, draft.parentId)]
          .filter(Boolean)
          .join(", ")}
      />
    </div>
  );
};
