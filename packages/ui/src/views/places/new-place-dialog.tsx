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
import type { GeocodeName } from "../../components/map/geocode";
import { PlacePicker } from "../../components/pickers";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { addNames, hitPosition, makeParent, missingNames } from "./lookup";
import type { ParentPlan } from "./lookup";
import { PlaceLookup } from "./place-lookup";
import type { Taken } from "./place-lookup";
import { parsePosition } from "./position";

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
  position: string;
  /** Places around it from the lookup, made together with it. */
  around: ParentPlan | null;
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
    around: null,
    isTypeChosen: false,
    name: "",
    names: [],
    parentId,
    position: "",
    type: "village",
  });
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const take = ({ fields, hit, names, plan }: Taken) => {
    const isNewAround = plan !== null && plan.create.length > 0;
    const parent = isNewAround
      ? { around: plan, parentId: null }
      : { around: null, parentId: plan?.parentId ?? null };
    patch({
      names: [...draft.names, ...missingNames(names, [draft.name])],
      ...(fields.includes("parentId") ? parent : {}),
      ...(fields.includes("position") ? { position: hitPosition(hit) } : {}),
      ...(fields.includes("type")
        ? { isTypeChosen: true, type: hit.type }
        : {}),
    });
  };

  const create = async () => {
    const position = parsePosition(draft.position);
    const at = position.ok ? position.value : null;
    const id = await run(
      async () =>
        await mutate((tx) => {
          const placeId = addPlace(tx, {
            lat: at?.lat ?? null,
            lng: at?.lng ?? null,
            name: draft.name.trim(),
            parentId: draft.around
              ? makeParent(tx, draft.around)
              : draft.parentId,
            type: draft.type,
          });
          addNames(tx, placeId, draft.names);
          return placeId;
        })
    );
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
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          autoFocus
          label={t("fields.name")}
          onChange={(name) => {
            // What was looked up belongs to the name it was looked up for.
            patch({ around: null, name, names: [], position: "" });
          }}
          required
          value={draft.name}
        />
        <SelectField
          label={t("fields.type")}
          onChange={(type) => {
            patch({ isTypeChosen: true, type });
          }}
          options={PLACE_TYPES.map((type) => ({
            label: t(`domain:placeType.${type}`),
            value: type,
          }))}
          value={draft.type}
        />
      </div>
      <PlacePicker
        canCreate={false}
        label={t("fields.parent")}
        onChange={(next) => {
          patch({ around: null, parentId: next });
        }}
        placeholder={t("fields.parentNone")}
        value={draft.parentId}
      />
      {draft.around ? (
        <p className="text-muted-foreground m-0 flex flex-wrap items-center gap-x-3 text-sm">
          {t("new.around", { places: draft.around.label })}
          <Button
            onClick={() => {
              patch({ around: null });
            }}
          >
            {t("common:actions.remove")}
          </Button>
        </p>
      ) : null}
      <PlaceLookup
        key={draft.name}
        around={draft.around?.label ?? placeLabel(snapshot, draft.parentId)}
        holds={{
          parentId: draft.parentId,
          position: draft.position,
          type: draft.isTypeChosen ? draft.type : "other",
        }}
        name={draft.name.trim()}
        onTake={take}
      />
      {draft.position ? (
        <p className="text-muted-foreground m-0 text-sm">
          {t("fields.position")}: {draft.position}
        </p>
      ) : null}
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={draft.name.trim() === ""}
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
