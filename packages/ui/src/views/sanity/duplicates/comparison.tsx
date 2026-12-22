import { Button } from "@ui-sdk/react/button";
import { DialogClose } from "@ui-sdk/react/dialog";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import {
  canMergeRecords,
  compareRecords,
  keepFirst,
  mergesInside,
  unchosenValues,
} from "@urahn/core";
import type {
  ComparedField,
  MergeField,
  MergeKind,
  RecordMerge,
} from "@urahn/core";
import { useMemo, useState } from "react";

import { Option } from "../../../components/option";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { formatRoute } from "../../../state/router";
import { CELL, KEPT, LABEL, ROW, STACKED_ROW } from "../grid";
import { pageOfRecord, storeMerges } from "./actions";
import { useRecordWords } from "./words";
import type { RecordWords } from "./words";

const Nothing = () => <span className="text-muted-foreground">–</span>;

interface RecordHeadProps {
  kind: MergeKind;
  id: string;
  words: RecordWords;
}

/** A record by name, with how much hangs on it. */
const RecordHead = ({ kind, id, words }: RecordHeadProps) => {
  const snapshot = useSnapshot();
  const page = pageOfRecord(snapshot, kind, id);
  const name = words.name(snapshot, kind, id);
  return (
    <span className="flex min-w-0 flex-col">
      {page ? (
        <a
          className="text-foreground leading-snug font-medium break-words no-underline hover:underline"
          href={formatRoute(page)}
        >
          {name}
        </a>
      ) : (
        <span className="leading-snug font-medium break-words">{name}</span>
      )}
      <span className="text-muted-foreground text-xs">
        {words.uses(snapshot, kind, id)}
      </span>
    </span>
  );
};

interface FieldRowProps {
  kind: MergeKind;
  ids: readonly string[];
  compared: ComparedField;
  chosen: string;
  onChoose: (id: string) => void;
  words: RecordWords;
}

/** What the records say about one thing; where they differ, one leads. */
const FieldRow = ({
  kind,
  ids,
  compared,
  chosen,
  onChoose,
  words,
}: FieldRowProps) => {
  const snapshot = useSnapshot();
  const { differs, field, says } = compared;
  const label = words.field(kind, field);
  const valueOf = (id: string): string =>
    words.value(snapshot, kind, id, field);
  const saidOf = (id: string): string => says[ids.indexOf(id)] ?? "";
  const isPair = ids.length === 2;
  // Of more than two records each value stands once, below the others.
  const shown = isPair
    ? ids
    : ids.filter(
        (id, index) => saidOf(id) !== "" && says.indexOf(saidOf(id)) === index
      );
  const row = isPair ? ROW : STACKED_ROW;
  const texts = (
    <>
      {shown.map((id) => (
        <span className={CELL} key={id}>
          <span className="min-w-0 break-words hyphens-auto">
            {valueOf(id) || <Nothing />}
          </span>
        </span>
      ))}
    </>
  );
  if (!differs) {
    return (
      <div className={row}>
        <span className={LABEL}>{label}</span>
        {texts}
      </div>
    );
  }
  const leading = shown.find((id) => saidOf(id) === saidOf(chosen)) ?? null;
  const choices = shown.map((id) =>
    saidOf(id) === "" ? (
      <span className={CELL} key={id}>
        <Nothing />
      </span>
    ) : (
      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the radio inside is the control
      <label className={`${CELL} ${id === leading ? KEPT : ""}`} key={id}>
        <Radio aria-label={valueOf(id)} className="mt-0.5" value={id}>
          <RadioIndicator />
        </Radio>
        <span className="min-w-0 break-words hyphens-auto">{valueOf(id)}</span>
      </label>
    )
  );
  return (
    <RadioGroup
      aria-label={label}
      className={row}
      onValueChange={(next: string | null) => {
        if (next) {
          onChoose(next);
        }
      }}
      value={leading}
    >
      <span className={LABEL}>{label}</span>
      {isPair ? choices : <div className="flex flex-col gap-1">{choices}</div>}
    </RadioGroup>
  );
};

/** One thing that would become one along with the records. */
const keyOfMerge = ({ keepId }: RecordMerge): string => keepId;

/** The set with the id in it, or without. */
const toggled = (
  set: ReadonlySet<string>,
  id: string,
  isIn: boolean
): ReadonlySet<string> => {
  const next = new Set(set);
  if (isIn) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
};

export interface ComparisonProps {
  kind: MergeKind;
  ids: readonly string[];
  /** This record stays, whichever is used more: its page is being edited. */
  keepId?: string;
  /** Offered where the app asked whether they are one, not the user. */
  onDifferent?: (ids: readonly string[]) => void;
  /** After merging, with the record that stayed. */
  onMerged?: (keepId: string) => void;
  /** The comparison stands in a dialog, which it can close. */
  inDialog?: boolean;
}

/**
 * Records of one place, source, archive or citation next to each other, and
 * what the one they become will say. Everything is preset, so agreeing is
 * one press; what differs, and what comes along, can be chosen.
 */
export const RecordComparison = ({
  kind,
  ids: offered,
  keepId,
  onDifferent,
  onMerged,
  inDialog = false,
}: ComparisonProps) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const words = useRecordWords();
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [choices, setChoices] = useState<Partial<Record<MergeField, string>>>(
    {}
  );
  const [separate, setSeparate] = useState<ReadonlySet<string>>(new Set());
  const ids = useMemo(() => {
    const taken = offered.filter((id) => !leftOut.has(id));
    return keepId
      ? [keepId, ...taken.filter((id) => id !== keepId)]
      : keepFirst(snapshot, kind, taken);
  }, [offered, leftOut, keepId, snapshot, kind]);
  const compared = useMemo(
    () => compareRecords(snapshot, kind, ids),
    [snapshot, kind, ids]
  );
  const [first = "", ...otherIds] = ids;
  const merge: RecordMerge = { choices, keepId: first, kind, otherIds };
  const within = useMemo(
    () =>
      mergesInside(snapshot, { keepId: first, kind, otherIds: ids.slice(1) }),
    [snapshot, first, kind, ids]
  );
  const chosenOf = ({ choice, field }: ComparedField): string => {
    const chosen = choices[field];
    return chosen && ids.includes(chosen) ? chosen : choice;
  };
  const unchosen = unchosenValues(compared, kind, ids, chosenOf);
  const canMerge = canMergeRecords(snapshot, kind, ids);
  const store = async () => {
    const leads = compared.find(
      ({ field }) => field === "name" || field === "title" || field === "page"
    );
    const name = leads
      ? words.value(snapshot, kind, chosenOf(leads), leads.field)
      : "";
    const done = await storeMerges(
      snapshot,
      [merge, ...within.filter((inner) => !separate.has(keyOfMerge(inner)))],
      words.notes(snapshot),
      t("done", { name })
    );
    if (done) {
      onMerged?.(first);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        {offered.length === 2 ? (
          <div className={ROW}>
            <span />
            {ids.map((id) => (
              <span className={CELL} key={id}>
                <RecordHead id={id} kind={kind} words={words} />
              </span>
            ))}
          </div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 pb-2">
            {offered.map((id) => (
              <li key={id}>
                <Option
                  checked={!leftOut.has(id)}
                  disabled={!leftOut.has(id) && ids.length === 2}
                  onChange={(isIn) => {
                    setLeftOut((before) => toggled(before, id, !isIn));
                  }}
                >
                  <RecordHead id={id} kind={kind} words={words} />
                </Option>
              </li>
            ))}
          </ul>
        )}
        {compared
          .filter(({ says }) => says.some(Boolean))
          .map((entry) => (
            <FieldRow
              chosen={chosenOf(entry)}
              compared={entry}
              ids={ids}
              key={entry.field}
              kind={kind}
              onChoose={(id) => {
                setChoices((before) => ({ ...before, [entry.field]: id }));
              }}
              words={words}
            />
          ))}
      </div>
      {kind === "place" && within.length > 0 ? (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0 text-sm">
          <legend className="text-muted-foreground p-0 pb-1.5">
            {t("within.title")}
          </legend>
          {within.map((inner) => (
            <Option
              checked={!separate.has(keyOfMerge(inner))}
              key={keyOfMerge(inner)}
              onChange={(isIn) => {
                setSeparate((before) =>
                  toggled(before, keyOfMerge(inner), !isIn)
                );
              }}
            >
              {snapshot.places.get(inner.keepId)?.name}
            </Option>
          ))}
        </fieldset>
      ) : null}
      {kind === "source" && within.length > 0 ? (
        <p className="m-0 text-sm text-pretty">
          {t("within.citations", {
            count: within.reduce(
              (sum, inner) => sum + inner.otherIds.length,
              0
            ),
          })}
        </p>
      ) : null}
      {unchosen.length > 0 ? (
        <p className="text-muted-foreground m-0 text-sm text-pretty">
          {t(kind === "place" ? "unchosen.place" : "unchosen.other")}
        </p>
      ) : null}
      <div
        className={`flex flex-wrap gap-2 ${inDialog ? "justify-end" : ""}`}
        data-slot={inDialog ? "form-actions" : undefined}
      >
        {inDialog ? (
          <DialogClose>{t("common:actions.cancel")}</DialogClose>
        ) : null}
        {onDifferent ? (
          <Button
            onClick={() => {
              onDifferent(ids);
            }}
          >
            {t(`different.${kind}`)}
          </Button>
        ) : null}
        <Button
          data-variant="solid"
          disabled={!canMerge}
          onClick={() => {
            void store();
          }}
        >
          {t("merge")}
        </Button>
      </div>
    </div>
  );
};
