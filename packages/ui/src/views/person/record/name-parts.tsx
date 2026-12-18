import { Button } from "@ui-sdk/react/button";
import { isWithheldByDefault, toCanonical } from "@urahn/core";
import type { NameForm } from "@urahn/core";
import { StarIcon, XIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { DateField } from "../../../components/date-field";
import {
  hasNameParts,
  isCallNameConsistent,
  offersPart,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import {
  Add,
  ChoiceValue,
  Control,
  Fact,
  Facts,
  RemoveButton,
  TextValue,
} from "../../../components/record-field";
import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import type { NameEntry } from "../edit/draft";
import {
  CallNameChoices,
  hasCallNameChoices,
  useNameTypeOptions,
} from "../edit/name-fields";
import { formLabel, formScriptText, formText } from "./name-forms";

/**
 * Given names and surname of the primary name are the page's title; these
 * are the parts beside them.
 */
export const BESIDE_TITLE = [
  "callName",
  "nickname",
  "prefix",
  "surnamePrefix",
  "suffix",
] as const;

const ALL_PARTS = ["given", "surname", ...BESIDE_TITLE] as const;

/** The parts of a name that are typed. */
export type NamePart = (typeof ALL_PARTS)[number];

/**
 * How wide a part's field is: as wide as what it holds, so a title ("Dr.")
 * does not get a field across the page. Given names and surname take it all.
 */
const SHORT = "max-w-72";
const WIDTHS: Record<NamePart, string> = {
  callName: SHORT,
  given: "max-w-md",
  nickname: SHORT,
  prefix: SHORT,
  suffix: SHORT,
  surname: "max-w-md",
  surnamePrefix: SHORT,
};

/** Parts that are rare enough to show what is meant by them. */
const EXAMPLES: Partial<Record<NamePart, string>> = {
  prefix: "nameEditor.prefixPlaceholder",
  suffix: "nameEditor.suffixPlaceholder",
  surnamePrefix: "nameEditor.surnamePrefixPlaceholder",
};

interface NamePartsProps {
  entry: NameEntry;
  /** The entry as it is stored; none for a name that was just added. */
  saved: NameEntry | undefined;
  /** The part whose field takes the cursor; none while the parts close. */
  focus: NamePart | null;
  onChange: (changes: Partial<NameDraft>) => void;
  onPrimary: () => void;
  onRemove: () => void;
}

const exampleOf = (part: NamePart, t: (key: string) => string): string => {
  const example = EXAMPLES[part];
  return example ? t(example) : "";
};

interface CallNameFactProps {
  entry: NameEntry;
  saved: NameEntry | undefined;
  /** The call name was pressed in the line: its choice takes the cursor. */
  focus: boolean;
  onChange: (changes: Partial<NameDraft>) => void;
}

/**
 * The call name: one of the given names, picked by pressing it. A field
 * to type it is there only for one that is none of them, as a file may
 * bring it, with the warning that says so.
 */
const CallNameFact = ({ entry, saved, focus, onChange }: CallNameFactProps) => {
  const { t } = useTranslation("persons");
  const choices = useRef<HTMLFieldSetElement>(null);
  const consistent = isCallNameConsistent(entry);
  const picked = hasCallNameChoices(entry) && consistent;
  useEffect(() => {
    if (focus && picked) {
      const pressed = choices.current?.querySelector<HTMLElement>(
        '[aria-pressed="true"]'
      );
      (pressed ?? choices.current?.querySelector("button"))?.focus();
    }
  }, [focus, picked]);
  if (!(picked || entry.callName.trim() || saved?.callName.trim())) {
    // One given name: there is nothing to pick.
    return null;
  }
  if (picked) {
    return (
      <Fact label={t("name.callName")}>
        <fieldset
          aria-label={t("name.callName")}
          className="m-0 flex min-h-(--urahn-control-height) min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
          ref={choices}
        >
          <CallNameChoices draft={entry} patch={onChange} />
        </fieldset>
      </Fact>
    );
  }
  return (
    <Fact label={t("name.callName")}>
      <TextValue
        autoFocus={focus}
        className={WIDTHS.callName}
        label={t("name.callName")}
        onChange={(callName) => {
          onChange({ callName });
        }}
        saved={saved?.callName ?? ""}
        value={entry.callName}
      />
      {consistent ? null : (
        <p className="text-warning m-0 pb-1.5 text-xs">
          {t("nameEditor.callNameWarning")}
        </p>
      )}
    </Fact>
  );
};

type Order = "given" | "surname";

const orderOf = (surnameFirst: boolean): Order =>
  surnameFirst ? "surname" : "given";

/** Given name or family name first: "Anna Meier", "Nagy Imre", "孔德庸". */
const OrderFact = ({ entry, saved, onChange }: FormsProps) => {
  const { t } = useTranslation("persons");
  return (
    <Fact label={t("name.order")}>
      <ChoiceValue<Order>
        label={t("name.order")}
        onChange={(order) => {
          onChange({ surnameFirst: order === "surname" });
        }}
        options={[
          { label: t("name.givenFirst"), value: "given" },
          { label: t("name.surnameFirst"), value: "surname" },
        ]}
        saved={saved ? orderOf(saved.surnameFirst) : undefined}
        value={orderOf(entry.surnameFirst)}
      />
    </Fact>
  );
};

type Passing = "share" | "withhold";

/**
 * Whether a further name goes into files and posters. Without a choice of
 * its own it follows the rule of `isNameWithheld`, and says so.
 */
const WithholdFact = ({ entry, saved, onChange }: FormsProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const personId = entry.id ? snapshot.names.get(entry.id)?.personId : null;
  const byDefault = personId
    ? isWithheldByDefault(snapshot, {
        isPrimary: entry.isPrimary,
        personId,
        type: entry.type,
      })
    : false;
  const passing = (withhold: boolean | null): Passing =>
    (withhold ?? byDefault) ? "withhold" : "share";
  return (
    <Fact label={t("name.passOn")}>
      <ChoiceValue<Passing>
        label={t("name.passOn")}
        onChange={(next) => {
          onChange({ withhold: next === "withhold" });
        }}
        options={[
          { label: t("name.share"), value: "share" },
          { label: t("name.withhold"), value: "withhold" },
        ]}
        saved={saved ? passing(saved.withhold) : undefined}
        silent="share"
        value={passing(entry.withhold)}
      />
      {entry.withhold === null && byDefault ? (
        <p className="text-muted-foreground m-0 pb-1.5 text-xs">
          {t("nameEditor.withheldHint")}
        </p>
      ) : null}
    </Fact>
  );
};

interface FormsProps {
  entry: NameEntry;
  saved: NameEntry | undefined;
  onChange: (changes: Partial<NameDraft>) => void;
}

/**
 * The same name in other scripts: given names, family name and the script
 * or transcription ("Pinyin", `ja-Latn`) of each, and a way to add one.
 */
const FormFacts = ({ entry, saved, onChange }: FormsProps) => {
  const { t } = useTranslation("persons");
  const locale = useLocale();
  const setForm = (index: number, changes: Partial<NameForm>) => {
    onChange({
      forms: entry.forms.map((form, at) => {
        if (at !== index) {
          return form;
        }
        // A form typed anew is no longer the one a 5.5.1 file had.
        const retyped = "language" in changes;
        const { origin, method, ...rest } = form;
        return retyped ? { ...rest, ...changes } : { ...form, ...changes };
      }),
    });
  };
  return (
    <>
      {entry.forms.map((form, index) => {
        const before = saved?.forms[index];
        const label = formLabel(form, locale, t("name.form"));
        return (
          // oxlint-disable-next-line react/no-array-index-key -- forms have no id of their own
          <Fact key={index} label={label}>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-x-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_auto]">
              <TextValue
                autoFocus={
                  form.given === undefined && form.surname === undefined
                }
                label={`${label}: ${t("name.given")}`}
                onChange={(given) => {
                  setForm(index, { given });
                }}
                placeholder={t("name.given")}
                saved={before?.given ?? ""}
                value={form.given ?? ""}
              />
              <TextValue
                label={`${label}: ${t("name.surname")}`}
                onChange={(surname) => {
                  setForm(index, { surname });
                }}
                placeholder={t("name.surname")}
                saved={before?.surname ?? ""}
                value={form.surname ?? ""}
              />
              <div className="min-w-0 max-sm:col-span-2 max-sm:row-start-2">
                <TextValue
                  label={t("name.formScript")}
                  onChange={(language) => {
                    setForm(index, { language });
                  }}
                  placeholder={t("nameEditor.formScriptPlaceholder")}
                  saved={before ? formScriptText(before) : ""}
                  value={formScriptText(form)}
                />
              </div>
              <div className="col-start-3 row-start-1 sm:col-start-4">
                <RemoveButton
                  label={t("nameEditor.formRemove", {
                    name: formText(form) || label,
                  })}
                  onClick={() => {
                    onChange({
                      forms: entry.forms.filter((_, at) => at !== index),
                    });
                  }}
                />
              </div>
            </div>
          </Fact>
        );
      })}
      <Fact label={entry.forms.length === 0 ? t("name.form") : ""}>
        <Add
          label={t("nameEditor.formAdd")}
          onAdd={() => {
            onChange({
              forms: [
                ...entry.forms,
                { language: null, surnameFirst: entry.surnameFirst },
              ],
            });
          }}
        />
      </Fact>
    </>
  );
};

/**
 * One name of a person with all its parts, as facts that are fields. For
 * the primary name the title already holds given names and surname, so
 * only what the title does not show is listed. A further name leads with
 * its kind and can be removed or take the primary name's place.
 */
export const NameParts = ({
  entry,
  saved,
  focus,
  onChange,
  onPrimary,
  onRemove,
}: NamePartsProps) => {
  const { t } = useTranslation("persons");
  const further = !entry.isPrimary;
  const types = useNameTypeOptions();
  // Read from the stored name, so a field does not go while it is emptied.
  const parts = (further ? ALL_PARTS : BESIDE_TITLE).filter((part) =>
    offersPart(saved ?? entry, part)
  );
  const type = (
    <Fact label={t("name.type")}>
      <ChoiceValue
        label={t("name.type")}
        onChange={(next) => {
          onChange({ type: next });
        }}
        open
        options={types}
        saved={saved?.type}
        value={entry.type}
      />
    </Fact>
  );
  return (
    <fieldset
      aria-label={t(further ? "edit.name.furtherOne" : "name.primary")}
      className="flex min-w-0 flex-col gap-1 pt-2 pb-1"
    >
      <Facts>
        {further ? type : null}
        {parts.map((part) =>
          part === "callName" ? (
            <CallNameFact
              entry={entry}
              focus={focus === part}
              key={part}
              onChange={onChange}
              saved={saved}
            />
          ) : (
            <Fact key={part} label={t(`name.${part}`)}>
              <TextValue
                autoFocus={focus === part}
                className={WIDTHS[part]}
                label={t(`name.${part}`)}
                onChange={(value) => {
                  onChange({ [part]: value });
                }}
                placeholder={exampleOf(part, t)}
                saved={saved?.[part] ?? ""}
                value={entry[part]}
              />
            </Fact>
          )
        )}
        {further ? null : type}
        <Fact label={t("name.period")}>
          <Control
            changed={
              (saved?.date ? toCanonical(saved.date) : "") !==
              (entry.date ? toCanonical(entry.date) : "")
            }
          >
            <DateField
              className={`w-full ${SHORT}`}
              label={t("name.period")}
              onChange={(date) => {
                onChange({ date });
              }}
              value={entry.date}
              variant="inline"
            />
          </Control>
        </Fact>
        <Fact label={t("name.language")}>
          <TextValue
            className={SHORT}
            label={t("name.language")}
            onChange={(language) => {
              onChange({ language });
            }}
            placeholder={t("nameEditor.languagePlaceholder")}
            saved={saved?.language ?? ""}
            value={entry.language}
          />
        </Fact>
        {further ? (
          <WithholdFact entry={entry} onChange={onChange} saved={saved} />
        ) : null}
        <OrderFact entry={entry} onChange={onChange} saved={saved} />
        <FormFacts entry={entry} onChange={onChange} saved={saved} />
      </Facts>
      {further ? (
        <div className="flex flex-wrap gap-x-3">
          <Button
            className="-ms-2"
            data-variant="ghost"
            disabled={!hasNameParts(entry)}
            onClick={onPrimary}
          >
            <StarIcon aria-hidden="true" />
            {t("edit.name.usePrimary")}
          </Button>
          <Button data-variant="ghost" onClick={onRemove}>
            <XIcon aria-hidden="true" />
            {t("common:actions.remove")}
          </Button>
        </div>
      ) : null}
    </fieldset>
  );
};
