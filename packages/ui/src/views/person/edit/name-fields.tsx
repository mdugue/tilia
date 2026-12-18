import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { NAME_TYPES } from "@urahn/core";
import { useMemo, useState } from "react";

import {
  OptionSelect,
  TextField,
} from "../../../components/editors/form-parts";
import {
  givenNamesOf,
  isCallNameConsistent,
  offersPart,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import { useTranslation } from "../../../i18n";

export interface NameFieldsProps {
  draft: NameDraft;
  patch: (changes: Partial<NameDraft>) => void;
  autoFocus?: boolean;
  /** Show every part at once instead of behind "more name parts". */
  full?: boolean;
}

type CallNameProps = Pick<NameFieldsProps, "draft" | "patch">;

/** The given names as buttons: the pressed one is the call name. */
export const CallNameChoices = ({ draft, patch }: CallNameProps) => {
  const current = draft.callName.trim().toLowerCase();
  return givenNamesOf(draft.given).map((candidate) => {
    const pressed = candidate.toLowerCase() === current;
    return (
      <button
        aria-pressed={pressed}
        className="border-border hover:bg-muted aria-pressed:border-primary aria-pressed:bg-accent-soft aria-pressed:text-primary rounded-full border px-2.5 py-0.5 text-xs max-md:min-h-9 max-md:px-3.5"
        key={candidate}
        onClick={() => {
          patch({ callName: pressed ? "" : candidate });
        }}
        type="button"
      >
        {candidate}
      </button>
    );
  });
};

/** Whether there is a call name to pick: only among several given names. */
export const hasCallNameChoices = (draft: NameDraft): boolean =>
  givenNamesOf(draft.given).length > 1;

/** Quick pick of the call name among several given names. */
const CallNameChips = ({ draft, patch }: CallNameProps) => {
  const { t } = useTranslation("persons");
  if (!hasCallNameChoices(draft)) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-muted-foreground text-xs">
        {t("name.callName")}
      </span>
      <CallNameChoices draft={draft} patch={patch} />
    </div>
  );
};

const MainParts = ({ draft, patch, autoFocus }: NameFieldsProps) => {
  const { t } = useTranslation("persons");
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        <TextField
          autoFocus={autoFocus}
          label={t("name.given")}
          onChange={(given) => {
            patch({ given });
          }}
          value={draft.given}
        />
        <TextField
          label={t("name.surname")}
          onChange={(surname) => {
            patch({ surname });
          }}
          value={draft.surname}
        />
      </div>
      <CallNameChips draft={draft} patch={patch} />
    </div>
  );
};

/** The kinds of name there are, for a select. */
export const useNameTypeOptions = () => {
  const { t } = useTranslation("persons");
  return useMemo(
    () =>
      NAME_TYPES.map((type) => ({
        label: t(`domain:nameType.${type}`),
        value: type,
      })),
    [t]
  );
};

const RareParts = ({ draft, patch }: NameFieldsProps) => {
  const { t } = useTranslation("persons");
  const consistent = isCallNameConsistent(draft);
  const types = useNameTypeOptions();
  // Taken when the name opens, so a field does not go while it is emptied.
  const [offered] = useState(() => ({
    callName: offersPart(draft, "callName"),
    nickname: offersPart(draft, "nickname"),
  }));
  return (
    <div className="text-foreground grid gap-x-3 gap-y-4 sm:grid-cols-6">
      <TextField
        className="sm:col-span-2"
        label={t("name.prefix")}
        onChange={(prefix) => {
          patch({ prefix });
        }}
        placeholder={t("nameEditor.prefixPlaceholder")}
        value={draft.prefix}
      />
      <TextField
        className="sm:col-span-2"
        label={t("name.surnamePrefix")}
        onChange={(surnamePrefix) => {
          patch({ surnamePrefix });
        }}
        placeholder={t("nameEditor.surnamePrefixPlaceholder")}
        value={draft.surnamePrefix}
      />
      <TextField
        className="sm:col-span-2"
        label={t("name.suffix")}
        onChange={(suffix) => {
          patch({ suffix });
        }}
        placeholder={t("nameEditor.suffixPlaceholder")}
        value={draft.suffix}
      />
      {offered.callName ? (
        <TextField
          className="sm:col-span-3"
          description={
            <span className={consistent ? "" : "text-warning"}>
              {t(
                consistent
                  ? "nameEditor.callNameHint"
                  : "nameEditor.callNameWarning"
              )}
            </span>
          }
          label={t("name.callName")}
          onChange={(callName) => {
            patch({ callName });
          }}
          value={draft.callName}
        />
      ) : null}
      {offered.nickname ? (
        <TextField
          className="sm:col-span-3"
          label={t("name.nickname")}
          onChange={(nickname) => {
            patch({ nickname });
          }}
          value={draft.nickname}
        />
      ) : null}
      <OptionSelect
        className="sm:col-span-3"
        label={t("name.type")}
        onChange={(type) => {
          patch({ type });
        }}
        options={types}
        value={draft.type}
      />
      <TextField
        className="sm:col-span-3"
        description={t("nameEditor.languageHint")}
        label={t("name.language")}
        onChange={(language) => {
          patch({ language });
        }}
        placeholder={t("nameEditor.languagePlaceholder")}
        value={draft.language}
      />
    </div>
  );
};

const hasRareParts = (draft: NameDraft): boolean =>
  [draft.prefix, draft.surnamePrefix, draft.suffix, draft.nickname].some(
    (part) => part.trim() !== ""
  ) || !isCallNameConsistent(draft);

/**
 * The parts of one name. Given names and surname come first; the rarer
 * parts sit behind a disclosure unless `full` is set or they are in use.
 */
export const NameFields = (props: NameFieldsProps) => {
  const { t } = useTranslation("persons");
  const [open, setOpen] = useState(() => hasRareParts(props.draft));
  if (props.full) {
    return (
      <div className="flex flex-col gap-4">
        <MainParts {...props} />
        <RareParts {...props} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <MainParts {...props} />
      <Collapsible onOpenChange={setOpen} open={open}>
        <CollapsibleTrigger className="text-muted-foreground hover:text-foreground flex-row-reverse gap-1 text-xs">
          {t("edit.name.moreParts")}
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div className="pt-2 pb-1">
            <RareParts {...props} />
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
};
