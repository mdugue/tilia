import { Button } from "@ui-sdk/react/button";
import { MapPinPlusIcon, XIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { PlacePicker } from "../pickers";
import type { NewPlaceDraft } from "./event-draft";
import { TextField, PickerField } from "./form-parts";

interface PlaceFieldProps {
  placeId: string | null;
  newPlace: NewPlaceDraft | null;
  onChange: (next: {
    placeId: string | null;
    newPlace: NewPlaceDraft | null;
  }) => void;
}

/**
 * Place of an event: pick an existing one, or describe a new place (name
 * and optional parent) that is created together with the event.
 */
export const PlaceField = ({
  placeId,
  newPlace,
  onChange,
}: PlaceFieldProps) => {
  const { t } = useTranslation("persons");
  if (!newPlace) {
    return (
      <div className="flex flex-col gap-1">
        <PickerField>
          <PlacePicker
            label={t("eventEditor.place")}
            onChange={(next) => {
              onChange({ newPlace: null, placeId: next });
            }}
            placeholder={t("eventEditor.placePlaceholder")}
            value={placeId}
          />
        </PickerField>
        <div>
          <Button
            data-variant="ghost"
            onClick={() => {
              onChange({ newPlace: { name: "", parentId: null }, placeId });
            }}
            type="button"
          >
            <MapPinPlusIcon aria-hidden="true" />
            {t("eventEditor.newPlace")}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <fieldset className="border-border bg-surface flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <legend className="float-start flex-1 text-sm font-medium">
          {t("eventEditor.newPlace")}
        </legend>
        <Button
          aria-label={t("eventEditor.cancelNewPlace")}
          data-variant="ghost"
          onClick={() => {
            onChange({ newPlace: null, placeId });
          }}
          type="button"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          autoFocus
          label={t("eventEditor.newPlaceName")}
          onChange={(name) => {
            onChange({ newPlace: { ...newPlace, name }, placeId });
          }}
          value={newPlace.name}
        />
        <PickerField>
          <PlacePicker
            label={t("eventEditor.newPlaceParent")}
            onChange={(parentId) => {
              onChange({ newPlace: { ...newPlace, parentId }, placeId });
            }}
            placeholder={t("common:optional")}
            value={newPlace.parentId}
          />
        </PickerField>
      </div>
      <p className="text-muted-foreground text-xs">
        {t("eventEditor.newPlaceHint")}
      </p>
    </fieldset>
  );
};
