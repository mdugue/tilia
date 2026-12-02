import { NAME_TYPES } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { StarIcon, XIcon } from "lucide-react";
import { useMemo } from "react";

import {
  hasNameParts,
  isCallNameConsistent,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import {
  ChoiceValue,
  Fact,
  Facts,
  TextValue,
} from "../../../components/record-field";
import { useTranslation } from "../../../i18n";
import type { NameEntry } from "../edit/draft";
import { CallNameChoices, hasCallNameChoices } from "../edit/name-fields";

/** The parts of a name that are typed. */
export type NamePart =
  | "given"
  | "surname"
  | "prefix"
  | "surnamePrefix"
  | "suffix"
  | "callName"
  | "nickname";

/** Given names and surname of the primary name are the page's title. */
const BESIDE_TITLE = [
  "prefix",
  "surnamePrefix",
  "suffix",
  "callName",
  "nickname",
] as const;

const ALL_PARTS = ["given", "surname", ...BESIDE_TITLE] as const;

/** Parts that are rare enough to show what is meant by them. */
const EXAMPLES = {
  prefix: "nameEditor.prefixPlaceholder",
  suffix: "nameEditor.suffixPlaceholder",
  surnamePrefix: "nameEditor.surnamePrefixPlaceholder",
} as const;

const exampleOf = (part: NamePart) =>
  part === "prefix" || part === "suffix" || part === "surnamePrefix"
    ? EXAMPLES[part]
    : null;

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
  const types = useMemo(
    () =>
      NAME_TYPES.map((type) => ({
        label: t(`domain:nameType.${type}`),
        value: type,
      })),
    [t]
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
        {(further ? ALL_PARTS : BESIDE_TITLE).map((part) => {
          const example = exampleOf(part);
          return (
            <Fact key={part} label={t(`name.${part}`)}>
              <TextValue
                autoFocus={focus === part}
                label={t(`name.${part}`)}
                onChange={(value) => {
                  onChange({ [part]: value });
                }}
                placeholder={example ? t(example) : ""}
                saved={saved?.[part] ?? ""}
                value={entry[part]}
              />
              {part === "callName" && hasCallNameChoices(entry) ? (
                <div className="flex flex-wrap gap-1.5 pt-1 pb-1.5">
                  <CallNameChoices draft={entry} patch={onChange} />
                </div>
              ) : null}
              {part === "callName" && !isCallNameConsistent(entry) ? (
                <p className="text-warning m-0 pb-1.5 text-xs">
                  {t("nameEditor.callNameWarning")}
                </p>
              ) : null}
            </Fact>
          );
        })}
        {further ? null : type}
        <Fact label={t("name.language")}>
          <TextValue
            label={t("name.language")}
            onChange={(language) => {
              onChange({ language });
            }}
            placeholder="de, la, pl …"
            saved={saved?.language ?? ""}
            value={entry.language}
          />
        </Fact>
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
