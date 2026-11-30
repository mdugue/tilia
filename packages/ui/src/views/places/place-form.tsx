import { PLACE_TYPES, places } from "@tilia/core";
import type { Place, PlaceType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { ExternalLinkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { SelectField, TextField } from "../../components/data-table/toolbar";
import { PlacePicker } from "../../components/pickers";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import {
  govUrl,
  openStreetMapUrl,
  parseCoordinate,
  placeWithDescendants,
} from "./tree";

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

const ExternalLink = ({ href, label }: { href: string; label: string }) => (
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

/** Core data of a place. Mount with a key that changes when the row does. */
export const PlaceForm = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const saved = useMemo(() => draftOf(place), [place]);
  const [draft, setDraft] = useState(saved);
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const excluded = useMemo(
    () => [...placeWithDescendants(snapshot, place.id)],
    [snapshot, place.id]
  );
  const lat = parseCoordinate(draft.lat, "lat");
  const lng = parseCoordinate(draft.lng, "lng");
  const valid = lat.ok && lng.ok && draft.name.trim() !== "";
  const dirty = !isSame(draft, saved);

  const save = async () => {
    if (!(lat.ok && lng.ok && valid)) {
      return;
    }
    await run(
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
      },
      { success: t("common:feedback.saved") }
    );
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {place.lat !== null && place.lng !== null ? (
          <ExternalLink
            href={openStreetMapUrl(place.lat, place.lng)}
            label={t("links.osm")}
          />
        ) : null}
        {place.govId ? (
          <ExternalLink href={govUrl(place.govId)} label={t("links.gov")} />
        ) : null}
        <span className="flex-1" />
        <Button
          disabled={!dirty}
          onClick={() => {
            setDraft(saved);
          }}
        >
          {t("registers:form.reset")}
        </Button>
        <Button data-variant="solid" disabled={!(dirty && valid)} type="submit">
          {t("common:actions.save")}
        </Button>
      </div>
    </form>
  );
};
