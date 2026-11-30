import { addFamily, FAMILY_TYPES } from "@tilia/core";
import type { FamilyType } from "@tilia/core";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { useMemo, useState } from "react";

import {
  DialogFooter,
  OptionSelect,
  PickerField,
} from "../../components/editors/form-parts";
import type { Option } from "../../components/editors/form-parts";
import { PersonPicker } from "../../components/person-picker/field";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";

export const useFamilyTypeOptions = (): Option<FamilyType>[] => {
  const { t } = useTranslation("domain");
  return useMemo(
    () =>
      FAMILY_TYPES.map((type) => ({
        label: t(`familyType.${type}`),
        value: type,
      })),
    [t]
  );
};

const NewFamilyForm = ({ onDone }: { onDone: (familyId: string) => void }) => {
  const { t } = useTranslation("families");
  const types = useFamilyTypeOptions();
  const [partner1Id, setPartner1Id] = useState<string | null>(null);
  const [partner2Id, setPartner2Id] = useState<string | null>(null);
  const [type, setType] = useState<FamilyType>("marriage");
  const exclude1 = useMemo(
    () => (partner2Id ? [partner2Id] : []),
    [partner2Id]
  );
  const exclude2 = useMemo(
    () => (partner1Id ? [partner1Id] : []),
    [partner1Id]
  );

  const submit = async () => {
    const familyId = await run(
      async () =>
        await mutate((tx) => addFamily(tx, { partner1Id, partner2Id, type }))
    );
    if (familyId) {
      onDone(familyId);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div>
        <DialogTitle>{t("new.title")}</DialogTitle>
        <DialogDescription>{t("new.description")}</DialogDescription>
      </div>
      <PickerField>
        <PersonPicker
          exclude={exclude1}
          label={t("new.partner1")}
          onChange={setPartner1Id}
          placeholder={t("link.placeholder")}
          value={partner1Id}
        />
      </PickerField>
      <PickerField>
        <PersonPicker
          exclude={exclude2}
          label={t("new.partner2")}
          onChange={setPartner2Id}
          placeholder={t("link.placeholder")}
          value={partner2Id}
        />
      </PickerField>
      <OptionSelect
        label={t("detail.type")}
        onChange={setType}
        options={types}
        value={type}
      />
      <DialogFooter submitLabel={t("common:actions.create")} />
    </form>
  );
};

interface NewFamilyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (familyId: string) => void;
}

/** Founds a family from up to two existing persons. */
export const NewFamilyDialog = ({
  open,
  onOpenChange,
  onCreated,
}: NewFamilyDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <NewFamilyForm
          onDone={(familyId) => {
            onOpenChange(false);
            onCreated(familyId);
          }}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
