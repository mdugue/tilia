import {
  addChild,
  addEvent,
  addFamily,
  addPartner,
  addPerson,
  SEXES,
} from "@tilia/core";
import type { HistoricalDate, Sex, TreeSnapshot, Tx } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { useState } from "react";

import { useTranslation } from "../i18n";
import { useLabels } from "../lib/labels";
import { run } from "../lib/run";
import { mutate, setFocusPerson, useApp } from "../state/app";
import { navigate } from "../state/router";
import { closeNewPerson, useUi } from "../state/ui";
import type { NewPersonLink } from "../state/ui";
import { DateField } from "./date-field";

interface Draft {
  given: string;
  surname: string;
  sex: Sex;
  birth: HistoricalDate | null;
  death: HistoricalDate | null;
}

const EMPTY: Draft = {
  birth: null,
  death: null,
  given: "",
  sex: "U",
  surname: "",
};

const isSex = (value: unknown): value is Sex =>
  SEXES.some((sex) => sex === value);

/** The first family where `personId` is a child, if any. */
const birthFamilyOf = (
  snapshot: TreeSnapshot,
  personId: string
): string | undefined => snapshot.familiesByChild.get(personId)?.[0]?.familyId;

/** Puts the person into the free partner slot of a family, if any. */
const joinFamily = (
  tx: Tx,
  snapshot: TreeSnapshot,
  familyId: string,
  personId: string
): boolean => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  if (partners.length >= 2) {
    return false;
  }
  addPartner(tx, familyId, personId, partners[0]?.slot === 1 ? 2 : 1);
  return true;
};

const connect = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  link: NewPersonLink
): void => {
  if (link.kind === "partner-in-family") {
    joinFamily(tx, snapshot, link.familyId, personId);
  } else if (link.kind === "child-of-family") {
    addChild(tx, link.familyId, personId);
  } else if (link.kind === "child-of-person") {
    const familyId = addFamily(tx, { partner1Id: link.parentId });
    addChild(tx, familyId, personId);
  } else if (link.kind === "partner-of") {
    addFamily(tx, { partner1Id: link.personId, partner2Id: personId });
  } else if (link.kind === "parent-of") {
    const familyId = birthFamilyOf(snapshot, link.childId);
    if (!(familyId && joinFamily(tx, snapshot, familyId, personId))) {
      const created = addFamily(tx, { partner1Id: personId });
      addChild(tx, created, link.childId);
    }
  }
};

const save = async (
  draft: Draft,
  link: NewPersonLink,
  snapshot: TreeSnapshot
): Promise<string> =>
  await mutate((tx) => {
    const personId = addPerson(tx, {
      name: {
        given: draft.given.trim() || null,
        surname: draft.surname.trim() || null,
      },
      sex: draft.sex,
    });
    if (draft.birth) {
      addEvent(tx, {
        date: draft.birth,
        isPrimary: true,
        principalId: personId,
        type: "birth",
      });
    }
    if (draft.death) {
      addEvent(tx, {
        date: draft.death,
        isPrimary: true,
        principalId: personId,
        type: "death",
      });
    }
    connect(tx, snapshot, personId, link);
    return personId;
  });

const NewPersonForm = ({ link }: { link: NewPersonLink }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useApp((state) => state.snapshot);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const context: Record<NewPersonLink["kind"], string> = {
    "child-of-family": t("new.asChild"),
    "child-of-person":
      link.kind === "child-of-person"
        ? t("new.asChildOf", { name: labels.person(link.parentId) })
        : "",
    none: t("new.description"),
    "parent-of":
      link.kind === "parent-of"
        ? t("new.asParentOf", { name: labels.person(link.childId) })
        : "",
    "partner-in-family": t("new.asPartner"),
    "partner-of":
      link.kind === "partner-of"
        ? t("new.asPartnerOf", { name: labels.person(link.personId) })
        : "",
  };

  const submit = async () => {
    if (!snapshot) {
      return;
    }
    const personId = await run(async () => await save(draft, link, snapshot));
    if (personId) {
      closeNewPerson();
      if (link.kind === "none") {
        setFocusPerson(personId);
        navigate({ id: personId, view: "person" });
      }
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
        <DialogDescription>{context[link.kind]}</DialogDescription>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{t("name.given")}</FieldLabel>
          <Input
            autoFocus
            onValueChange={(given: string) => {
              patch({ given });
            }}
            value={draft.given}
          />
        </Field>
        <Field>
          <FieldLabel>{t("name.surname")}</FieldLabel>
          <Input
            onValueChange={(surname: string) => {
              patch({ surname });
            }}
            value={draft.surname}
          />
        </Field>
      </div>
      <SegmentedControl
        aria-label={t("sex")}
        onValueChange={(sex: string | null) => {
          if (isSex(sex)) {
            patch({ sex });
          }
        }}
        value={draft.sex}
      >
        <SegmentedControlIndicator />
        {SEXES.map((sex) => (
          <SegmentedControlItem key={sex} value={sex}>
            {t(`domain:sex.${sex}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className="grid gap-3 sm:grid-cols-2">
        <DateField
          label={t("domain:eventType.birth")}
          onChange={(birth) => {
            patch({ birth });
          }}
          value={draft.birth}
        />
        <DateField
          label={t("domain:eventType.death")}
          onChange={(death) => {
            patch({ death });
          }}
          value={draft.death}
        />
      </div>
      <div className="flex justify-end gap-2">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button data-variant="solid" type="submit">
          {t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

/** App-wide "new person" dialog, opened through `openNewPerson(link)`. */
export const NewPersonDialog = () => {
  const link = useUi((state) => state.newPerson);
  return (
    <Dialog
      onOpenChange={(open: boolean) => {
        if (!open) {
          closeNewPerson();
        }
      }}
      open={link !== null}
    >
      <DialogBackdrop />
      <DialogContent>
        {link ? <NewPersonForm key={JSON.stringify(link)} link={link} /> : null}
      </DialogContent>
    </Dialog>
  );
};
