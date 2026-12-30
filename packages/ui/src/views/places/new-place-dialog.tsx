import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { addPlace, PLACE_TYPES, placeLabel } from "@urahn/core";
import type { PlaceType } from "@urahn/core";
import { useState } from "react";

import { SelectField, TextField } from "../../components/data-table/toolbar";
import type { GeocodeHit, GeocodeName } from "../../components/map/geocode";
import { PlacePicker } from "../../components/pickers";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { addNames, makeParent, missingNames, takenValues } from "./lookup";
import type { Fillable, ParentPlan } from "./lookup";
import { PlaceLookup } from "./place-lookup";
import type { Taken } from "./place-lookup";
import { positionOf } from "./position";

interface NewPlaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selected parent, usually the place being viewed. */
  parentId: string | null;
}

interface Draft {
  name: string;
  type: PlaceType;
  parentId: string | null;
  /** The kind was chosen by hand; the one offered first is only a guess. */
  isTypeChosen: boolean;
}

/**
 * What the lookup filled in, on top of the draft: another hit or another
 * name replaces it as a whole, and what was entered by hand is back.
 */
interface Found {
  hit: GeocodeHit;
  type?: PlaceType;
  position?: string;
  parent?: ParentPlan;
  names: GeocodeName[];
}

const NewPlaceForm = ({
  parentId,
  onDone,
}: {
  parentId: string | null;
  onDone: () => void;
}) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const [draft, setDraft] = useState<Draft>({
    isTypeChosen: false,
    name: "",
    parentId,
    type: "village",
  });
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const [found, setFound] = useState<Found | null>(null);
  // A second press while the tree is read again would make it twice.
  const [busy, setBusy] = useState(false);
  const type = found?.type ?? draft.type;
  const position = found?.position ?? "";
  const parent = found?.parent;
  /** Places around it from the lookup, made together with it. */
  const around = parent && parent.create.length > 0 ? parent : null;
  const liesIn = parent ? parent.parentId : draft.parentId;
  const entered: Fillable = {
    parentId: draft.parentId,
    position: "",
    type: draft.isTypeChosen ? draft.type : "other",
  };

  const take = ({ fields, hit, names, plan }: Taken) => {
    setFound((current) => ({
      ...(current?.hit === hit
        ? current
        : { hit, names: missingNames(names, [draft.name]) }),
      ...(plan && fields.includes("parentId") ? { parent: plan } : {}),
      ...takenValues(hit, fields),
    }));
  };

  const create = async () => {
    setBusy(true);
    const at = positionOf(position);
    const id = await run(
      async () =>
        await mutate((tx) => {
          const placeId = addPlace(tx, {
            lat: at?.lat ?? null,
            lng: at?.lng ?? null,
            name: draft.name.trim(),
            parentId: parent ? makeParent(tx, parent) : draft.parentId,
            type,
          });
          addNames(tx, placeId, found?.names ?? []);
          return placeId;
        })
    );
    setBusy(false);
    if (id) {
      onDone();
      navigate({ id, view: "places" });
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void create();
      }}
    >
      <div>
        <DialogTitle>{t("new.title")}</DialogTitle>
        <DialogDescription>{t("new.description")}</DialogDescription>
      </div>
      <TextField
        autoFocus
        label={t("fields.name")}
        onChange={(name) => {
          // What was looked up belongs to the name it was looked up for.
          setFound(null);
          patch({ name });
        }}
        required
        value={draft.name}
      />
      <PlaceLookup
        key={draft.name}
        around={placeLabel(snapshot, draft.parentId)}
        before={entered}
        holds={{
          // Places still to be made have no id to compare.
          parentId: around ? null : liesIn,
          position,
          type: found?.type ?? entered.type,
        }}
        name={draft.name.trim()}
        onTake={take}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t("fields.type")}
          onChange={(next) => {
            setFound((current) => current && { ...current, type: undefined });
            patch({ isTypeChosen: true, type: next });
          }}
          options={PLACE_TYPES.map((option) => ({
            label: t(`domain:placeType.${option}`),
            value: option,
          }))}
          value={type}
        />
        <PlacePicker
          canCreate={false}
          label={t("fields.parent")}
          onChange={(next) => {
            setFound((current) => current && { ...current, parent: undefined });
            patch({ parentId: next });
          }}
          placeholder={t("fields.parentNone")}
          value={around ? null : liesIn}
        />
      </div>
      {around ? (
        <p className="text-muted-foreground m-0 flex flex-wrap items-center gap-x-3 text-sm">
          {t("new.around", { places: around.label })}
          <Button
            onClick={() => {
              setFound(
                (current) => current && { ...current, parent: undefined }
              );
            }}
          >
            {t("common:actions.remove")}
          </Button>
        </p>
      ) : null}
      {position ? (
        <p className="text-muted-foreground m-0 text-sm">
          {t("fields.position")}: {position}
        </p>
      ) : null}
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={busy || draft.name.trim() === ""}
          type="submit"
        >
          {t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

export const NewPlaceDialog = ({
  open,
  onOpenChange,
  parentId,
}: NewPlaceDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <NewPlaceForm
          onDone={() => {
            onOpenChange(false);
          }}
          parentId={parentId}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
