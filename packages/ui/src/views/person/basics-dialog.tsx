import { SEXES, updatePerson } from "@tilia/core";
import type { Person, Sex } from "@tilia/core";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { useMemo, useState } from "react";

import {
  DialogFooter,
  OptionSelect,
} from "../../components/editors/form-parts";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";

const LIVING_VALUES = ["unknown", "living", "deceased"] as const;
type LivingValue = (typeof LIVING_VALUES)[number];

const livingValueOf = (isLiving: boolean | null): LivingValue => {
  if (isLiving === null) {
    return "unknown";
  }
  return isLiving ? "living" : "deceased";
};

const LIVING_FLAG: Record<LivingValue, boolean | null> = {
  deceased: false,
  living: true,
  unknown: null,
};

const isSex = (value: unknown): value is Sex =>
  SEXES.some((sex) => sex === value);

interface BasicsFormProps {
  person: Person;
  onDone: () => void;
}

const BasicsForm = ({ person, onDone }: BasicsFormProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const [sex, setSex] = useState<Sex>(person.sex);
  const [living, setLiving] = useState(livingValueOf(person.isLiving));
  const [isPrivate, setIsPrivate] = useState(person.isPrivate);
  const livingOptions = useMemo(
    () =>
      LIVING_VALUES.map((value) => ({
        label: t(`basics.living.${value}`),
        value,
      })),
    [t]
  );

  const submit = async () => {
    await run(async () => {
      await mutate((tx) => {
        updatePerson(tx, person.id, {
          isLiving: LIVING_FLAG[living],
          isPrivate,
          sex,
        });
      });
    });
    onDone();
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
        <DialogTitle>{t("basics.title")}</DialogTitle>
        <DialogDescription>{labels.person(person.id)}</DialogDescription>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium" id="person-basics-sex">
          {t("sex")}
        </span>
        <SegmentedControl
          aria-labelledby="person-basics-sex"
          onValueChange={(next: string | null) => {
            if (isSex(next)) {
              setSex(next);
            }
          }}
          value={sex}
        >
          <SegmentedControlIndicator />
          {SEXES.map((option) => (
            <SegmentedControlItem key={option} value={option}>
              {t(`domain:sex.${option}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <OptionSelect
        label={t("basics.living.label")}
        onChange={setLiving}
        options={livingOptions}
        value={living}
      />
      <label className="flex items-center gap-3">
        <Switch
          checked={isPrivate}
          onCheckedChange={(checked: boolean) => {
            setIsPrivate(checked);
          }}
        >
          <SwitchThumb />
        </Switch>
        <span className="flex flex-col">
          <span className="text-sm font-medium">{t("basics.private")}</span>
          <span className="text-muted-foreground text-xs">
            {t("basics.privateHint")}
          </span>
        </span>
      </label>
      <DialogFooter submitLabel={t("common:actions.save")} />
    </form>
  );
};

interface BasicsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personId: string;
}

/** Sex and the living / private flags of a person. */
export const BasicsDialog = ({
  open,
  onOpenChange,
  personId,
}: BasicsDialogProps) => {
  const person = useSnapshot().persons.get(personId);
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogBackdrop />
      <DialogContent>
        {open && person ? (
          <BasicsForm
            onDone={() => {
              onOpenChange(false);
            }}
            person={person}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
