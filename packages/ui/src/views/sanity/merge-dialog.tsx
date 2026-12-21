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
import { canMergePersons, mergeDuplicate } from "@urahn/core";
import { useState } from "react";
import type { ReactNode } from "react";

import { PersonAvatar } from "../../components/person-avatar";
import { DatesLine } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useApp, useSnapshot } from "../../state/app";
import { keptByDefault } from "./compare";
import type {
  ComparedField,
  ComparedPerson,
  ComparedRelatives,
  Comparison as Compared,
  FieldKey,
  FieldValue,
} from "./compare";

/** The finding a comparison was opened from and what it shows. */
export interface MergePayload extends Compared {
  issueId: string;
  /** An ignored finding is not offered to be set aside again. */
  ignored: boolean;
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

const KEPT = "bg-accent-soft";
const ROW =
  "grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-1 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]";
const LABEL =
  "text-muted-foreground py-1.5 pe-1 text-xs hyphens-auto break-words sm:text-sm";
const CELL = "flex min-w-0 items-start gap-2 rounded-md px-2 py-1.5 text-sm";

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
  const label =
    key === "name" || key === "portrait" || key === "sex"
      ? t(`merge.rows.${key}`)
      : t(`domain:eventType.${key}`);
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

type Same = Readonly<Record<string, string>>;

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
  const taken = new Set(Object.values(same));
  const rows = [
    ...shared.map((person) => ({
      key: person.personId,
      left: <Relative person={person} />,
      right: <Relative person={person} />,
      sameHere: true,
    })),
    ...first.map((person) => {
      const twin = same[person.personId];
      const options = second.filter(
        ({ personId }) =>
          personId === twin ||
          (!taken.has(personId) && canBeOne(person.personId, personId))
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
  return (
    <section aria-label={label} className="flex flex-col gap-1">
      {rows.length === 0 ? (
        <div className={ROW}>
          <span className={LABEL}>{label}</span>
          <span className={CELL}>
            <Nothing />
          </span>
          <span className={CELL}>
            <Nothing />
          </span>
        </div>
      ) : (
        rows.map(({ key, left, right, sameHere }, index) => (
          <div className={ROW} key={key}>
            <span className={LABEL}>{index === 0 ? label : null}</span>
            <span className={`${CELL} ${sameHere ? KEPT : ""}`}>{left}</span>
            <span className={`${CELL} ${sameHere ? KEPT : ""}`}>{right}</span>
          </div>
        ))
      )}
    </section>
  );
};

interface ComparisonProps extends MergePayload {
  onDifferent: (issueId: string) => void;
}

/** The two records side by side, and what the one they become will say. */
const Comparison = ({
  issueId,
  ignored,
  sides,
  keepId,
  mergeable,
  fields,
  relatives,
  same: probablySame,
  onDifferent,
}: ComparisonProps) => {
  const { t } = useTranslation("sanity");
  // The merge goes by the tree as it is now, the view by the payload.
  const snapshot = useSnapshot();
  const [choices, setChoices] = useState<Partial<Record<FieldKey, string>>>({});
  const [same, setSame] = useState<Same>(probablySame);
  const choiceOf = (field: ComparedField): string | null =>
    choices[field.key] ?? field.choice;
  const chosen = (key: FieldKey): string | null => {
    const field = fields.find((candidate) => candidate.key === key);
    return field ? choiceOf(field) : null;
  };
  const twins = Object.entries(same);
  const name =
    fields
      .find((field) => field.key === "name")
      ?.values.find((value) => value?.id === chosen("name"))?.text ??
    sides.find((side) => side.personId === keepId)?.name ??
    "";
  const merge = async () => {
    mergeDialog.close();
    const { rows } = useApp.getState();
    const [first, second] = sides;
    const sex = chosen("sex");
    await run(
      async () => {
        await mutate((tx) => {
          if (!rows) {
            throw new Error("No project is open");
          }
          mergeDuplicate(tx, rows, {
            eventIds: fields.flatMap((field) =>
              field.key === "name" ||
              field.key === "portrait" ||
              field.key === "sex"
                ? []
                : (choiceOf(field) ?? [])
            ),
            keepId,
            nameId: chosen("name"),
            otherId:
              keepId === first.personId ? second.personId : first.personId,
            primaryMediaId: chosen("portrait") ?? undefined,
            relatives: twins.map(([a, b]) => {
              const kept = keptByDefault(snapshot, a, b);
              return { keepId: kept, otherId: kept === a ? b : a };
            }),
            sex: sex === "M" || sex === "F" || sex === "X" ? sex : undefined,
          });
        });
      },
      {
        success:
          twins.length > 0
            ? t("merge.doneWith", { count: twins.length, name })
            : t("merge.done", { name }),
      }
    );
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
            canBeOne={(a, b) => canMergePersons(snapshot, a, b)}
            key={group.relation}
            onSame={(firstId, secondId) => {
              setSame((before) => {
                const next = new Map(Object.entries(before));
                next.delete(firstId);
                if (secondId) {
                  next.set(firstId, secondId);
                }
                return Object.fromEntries(next);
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
        {ignored ? null : (
          <Button
            onClick={() => {
              onDifferent(issueId);
              mergeDialog.close();
            }}
          >
            {t("merge.different")}
          </Button>
        )}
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
 * Compares the two persons of a possible duplicate and merges them into
 * one, with the values and relatives the user chose, or sets the finding
 * aside as two people.
 */
export const MergeDialog = ({
  onDifferent,
}: {
  onDifferent: (issueId: string) => void;
}) => (
  <Dialog controller={mergeDialog}>
    <DialogBackdrop />
    <DialogContent<Opened> data-size="wide">
      {({ payload }) =>
        payload ? (
          <Comparison
            {...payload}
            key={payload.opening}
            onDifferent={onDifferent}
          />
        ) : null
      }
    </DialogContent>
  </Dialog>
);
