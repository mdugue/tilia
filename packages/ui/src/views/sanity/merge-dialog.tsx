import { Button } from "@ui-sdk/react/button";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { canMergePersons, mergeDuplicate, mergedPairOf } from "@urahn/core";
import { useState } from "react";
import type { ReactNode } from "react";

import { PersonAvatar } from "../../components/person-avatar";
import { DatesLine } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useApp, useSnapshot } from "../../state/app";
import { currentRoute, navigate } from "../../state/router";
import { isEventField } from "./compare";
import type {
  ComparedField,
  ComparedPerson,
  ComparedRelatives,
  Comparison as Compared,
  FieldKey,
  FieldValue,
} from "./compare";
import { callDifferent } from "./duplicates/actions";
import { CELL, KEPT, LABEL, ROW } from "./grid";

/** What a comparison shows, and what else follows from the answer. */
export interface MergePayload extends Compared {
  /**
   * The app asks whether the two are one, so "different" is an answer; not
   * set where the user said they are.
   */
  isQuestion?: boolean;
  /** Once the user called them different. */
  onDifferent?: () => void;
}

/** Each opening compares afresh, also for the same finding. */
type Opened = MergePayload & { opening: number };

const mergeDialog = createDialogController<Opened>();
let openings = 0;

/** Puts the two records of a possible duplicate side by side. */
export const openMergeDialog = (payload: MergePayload): void => {
  openings += 1;
  void mergeDialog.open({ payload: { ...payload, opening: openings } });
};

const Nothing = () => <span className="text-muted-foreground">–</span>;

interface FieldRowProps {
  field: ComparedField;
  sides: MergePayload["sides"];
  chosen: string | null;
  onChoose: (id: string) => void;
}

/** One statement of both records; where they differ, one is chosen to lead. */
const FieldRow = ({ field, sides, chosen, onChoose }: FieldRowProps) => {
  const { t } = useTranslation("sanity");
  const { key, values } = field;
  const label = isEventField(key)
    ? t(`domain:eventType.${key}`)
    : t(`merge.rows.${key}`);
  const textOf = (value: FieldValue): string =>
    key === "sex" ? t(`domain:sex.${value.id}`) : value.text;
  const contentOf = (value: FieldValue | null, index: number): ReactNode => {
    const side = sides[index];
    if (value && key === "portrait" && side) {
      return <PersonAvatar personId={side.personId} size="lg" />;
    }
    return (value && textOf(value)) || <Nothing />;
  };
  if (chosen === null) {
    return (
      <div className={ROW}>
        <span className={LABEL}>{label}</span>
        {values.map((value, index) => (
          <span className={CELL} key={sides[index]?.personId}>
            <span className="min-w-0 break-words hyphens-auto">
              {contentOf(value, index)}
            </span>
          </span>
        ))}
      </div>
    );
  }
  return (
    <RadioGroup
      aria-label={label}
      className={ROW}
      onValueChange={(next: string | null) => {
        if (next) {
          onChoose(next);
        }
      }}
      value={chosen}
    >
      <span className={LABEL}>{label}</span>
      {values.map((value, index) =>
        value ? (
          // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the radio inside is the control
          <label
            className={`${CELL} ${value.id === chosen ? KEPT : ""}`}
            key={value.id}
          >
            <Radio
              aria-label={
                key === "portrait"
                  ? t("merge.portraitOf", {
                      name: sides[index]?.name ?? "",
                      number: index + 1,
                    })
                  : textOf(value) || label
              }
              className="mt-0.5"
              value={value.id}
            >
              <RadioIndicator />
            </Radio>
            <span className="min-w-0 break-words hyphens-auto">
              {contentOf(value, index)}
            </span>
          </label>
        ) : null
      )}
    </RadioGroup>
  );
};

const Relative = ({ person }: { person: ComparedPerson }) => (
  <span className="flex min-w-0 flex-col">
    <span className="leading-snug break-words">{person.name}</span>
    <DatesLine sex={person.sex} text={person.lifespan} />
  </span>
);

/** Stands for "nobody of the other record" in the choice of a relative. */
const NOBODY = "nobody";

interface TwinSelectProps {
  person: ComparedPerson;
  /** Who of the other record can still be this person. */
  options: ComparedPerson[];
  value: string | undefined;
  onChange: (secondId: string | null) => void;
}

const withDates = ({ name, lifespan }: ComparedPerson): string =>
  lifespan ? `${name} (${lifespan})` : name;

/** Says who a relative of the one record is among those of the other. */
const TwinSelect = ({ person, options, value, onChange }: TwinSelectProps) => {
  const { t } = useTranslation("sanity");
  const chosen = options.find((option) => option.personId === value);
  return (
    <Select
      onValueChange={(next: string | null) => {
        onChange(next === NOBODY ? null : next);
      }}
      value={value ?? NOBODY}
    >
      <SelectTrigger
        className="w-full min-w-0 flex-1"
        aria-label={t("merge.twinOf", { name: person.name })}
        data-wraps=""
      >
        <SelectValue>
          {chosen ? withDates(chosen) : t("merge.noTwin")}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.personId} value={option.personId}>
            {withDates(option)}
            <SelectItemIndicator />
          </SelectItem>
        ))}
        <SelectItem value={NOBODY}>
          {t("merge.noTwin")}
          <SelectItemIndicator />
        </SelectItem>
      </SelectContent>
    </Select>
  );
};

type Same = Compared["same"];

interface RelativeRowsProps {
  relatives: ComparedRelatives;
  same: Same;
  onSame: (firstId: string, secondId: string | null) => void;
  canBeOne: (firstId: string, secondId: string) => boolean;
}

/** The relatives of one kind, each next to who they are on the other side. */
const RelativeRows = ({
  relatives,
  same,
  onSame,
  canBeOne,
}: RelativeRowsProps) => {
  const { t } = useTranslation("sanity");
  const { relation, shared, first, second } = relatives;
  const label = t(`merge.rows.${relation}`);
  const taken = new Set(same.values());
  const rows = [
    ...shared.map((person) => ({
      key: person.personId,
      left: <Relative person={person} />,
      right: <Relative person={person} />,
      sameHere: true,
    })),
    ...first.map((person) => {
      const twin = same.get(person.personId);
      const options = second.filter(
        ({ personId }) =>
          personId === twin || canBeOne(person.personId, personId)
      );
      return {
        key: person.personId,
        left: <Relative person={person} />,
        right:
          options.length > 0 ? (
            <TwinSelect
              onChange={(secondId) => {
                onSame(person.personId, secondId);
              }}
              options={options}
              person={person}
              value={twin}
            />
          ) : (
            <Nothing />
          ),
        sameHere: twin !== undefined,
      };
    }),
    ...second
      .filter(({ personId }) => !taken.has(personId))
      .map((person) => ({
        key: person.personId,
        left: <Nothing />,
        right: <Relative person={person} />,
        sameHere: false,
      })),
  ];
  if (rows.length === 0) {
    rows.push({
      key: relation,
      left: <Nothing />,
      right: <Nothing />,
      sameHere: false,
    });
  }
  return (
    <section aria-label={label} className="flex flex-col gap-1">
      {rows.map(({ key, left, right, sameHere }, index) => (
        <div className={ROW} key={key}>
          <span className={LABEL}>{index === 0 ? label : null}</span>
          <span className={`${CELL} ${sameHere ? KEPT : ""}`}>{left}</span>
          <span className={`${CELL} ${sameHere ? KEPT : ""}`}>{right}</span>
        </div>
      ))}
    </section>
  );
};

/** The two records side by side, and what the one they become will say. */
const Comparison = ({
  sides,
  keepId,
  mergeable,
  fields,
  relatives,
  same: probablySame,
  isQuestion,
  onDifferent,
}: MergePayload) => {
  const { t } = useTranslation("sanity");
  // The merge goes by the tree as it is now, the view by the payload.
  const snapshot = useSnapshot();
  const [first, second] = sides;
  const [choices, setChoices] = useState<Partial<Record<FieldKey, string>>>({});
  const [same, setSame] = useState<Same>(probablySame);
  const choiceOf = (field: ComparedField): string | null =>
    choices[field.key] ?? field.choice;
  const chosen = (key: FieldKey): string | null => {
    const field = fields.find((candidate) => candidate.key === key);
    return field ? choiceOf(field) : null;
  };
  const name =
    fields
      .find((field) => field.key === "name")
      ?.values.find((value) => value?.id === chosen("name"))?.text ??
    sides.find((side) => side.personId === keepId)?.name ??
    "";
  /** Nobody can be in two pairs, and the two compared are one already. */
  const canBeOne = (firstId: string, secondId: string): boolean => {
    const taken = new Set(sides.map((side) => side.personId));
    for (const [one, other] of same) {
      if (one !== firstId) {
        taken.add(one).add(other);
      }
    }
    return !(
      taken.has(firstId) ||
      taken.has(secondId) ||
      !canMergePersons(snapshot, firstId, secondId)
    );
  };
  const merge = async () => {
    mergeDialog.close();
    const { rows } = useApp.getState();
    const otherId =
      keepId === first.personId ? second.personId : first.personId;
    const sex = chosen("sex");
    const done = await run(
      async () => {
        await mutate((tx) => {
          if (!rows) {
            throw new Error("No project is open");
          }
          mergeDuplicate(tx, rows, {
            eventIds: fields.flatMap((field) =>
              isEventField(field.key) ? (choiceOf(field) ?? []) : []
            ),
            keepId,
            nameId: chosen("name"),
            otherId,
            primaryMediaId: chosen("portrait") ?? undefined,
            relatives: [...same].map(([a, b]) => mergedPairOf(snapshot, a, b)),
            sex: sex === "M" || sex === "F" || sex === "X" ? sex : undefined,
          });
        });
        return true;
      },
      {
        success:
          same.size > 0
            ? t("merge.doneWith", { count: same.size, name })
            : t("merge.done", { name }),
      }
    );
    const route = currentRoute();
    if (done && "id" in route && route.id === otherId) {
      // The page of the person who became part of the other leads there.
      navigate({ ...route, id: keepId }, { force: true, replace: true });
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <div>
        <DialogTitle>{t("merge.title")}</DialogTitle>
        <DialogDescription>{t("merge.description")}</DialogDescription>
      </div>
      <div className="flex flex-col gap-1">
        <div className={ROW}>
          <span />
          {sides.map((side) => (
            <span className={`${CELL} items-center`} key={side.personId}>
              <PersonAvatar
                className="max-sm:hidden"
                personId={side.personId}
                size="md"
              />
              <span className="flex min-w-0 flex-col">
                <span className="leading-snug font-medium text-balance break-words">
                  {side.name}
                </span>
                <DatesLine sex={side.sex} text={side.lifespan} />
              </span>
            </span>
          ))}
        </div>
        {fields.map((field) => (
          <FieldRow
            chosen={choiceOf(field)}
            field={field}
            key={field.key}
            onChoose={(id) => {
              setChoices((before) => ({ ...before, [field.key]: id }));
            }}
            sides={sides}
          />
        ))}
        {relatives.map((group) => (
          <RelativeRows
            canBeOne={canBeOne}
            key={group.relation}
            onSame={(firstId, secondId) => {
              setSame((before) => {
                const next = new Map(before);
                next.delete(firstId);
                if (secondId) {
                  next.set(firstId, secondId);
                }
                return next;
              });
            }}
            relatives={group}
            same={same}
          />
        ))}
      </div>
      <p className="text-sm text-pretty">
        {mergeable ? t("merge.summary") : t("merge.parentAndChild")}
      </p>
      <div
        className="flex flex-wrap justify-end gap-2"
        data-slot="form-actions"
      >
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        {isQuestion ? (
          <Button
            onClick={() => {
              mergeDialog.close();
              void callDifferent([first.personId, second.personId]);
              onDifferent?.();
            }}
          >
            {t("merge.different")}
          </Button>
        ) : null}
        {mergeable ? (
          <Button data-variant="solid" onClick={merge}>
            {t("merge.action")}
          </Button>
        ) : null}
      </div>
    </div>
  );
};

/**
 * Compares two persons who may be one and merges them, with the values and
 * relatives the user chose, or keeps them apart. Mounted once in the shell.
 */
export const MergeDialog = () => (
  <Dialog controller={mergeDialog}>
    <DialogBackdrop />
    <DialogContent<Opened> data-size="wide">
      {({ payload }) =>
        payload ? <Comparison {...payload} key={payload.opening} /> : null
      }
    </DialogContent>
  </Dialog>
);
