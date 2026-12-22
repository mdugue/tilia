import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { SEXES } from "@urahn/core";
import type { Sex } from "@urahn/core";
import { useMemo } from "react";

import { FormSection } from "../../../components/form-section";
import { useTranslation } from "../../../i18n";
import { ChoiceChips } from "./choice-chips";
import { LIVING_VALUES } from "./draft";
import type { DraftPatch, PersonDraft } from "./draft";

const SEX_GLYPH: Record<Sex, { glyph: string; glyphClass: string }> = {
  F: { glyph: "♀", glyphClass: "text-sex-f" },
  M: { glyph: "♂", glyphClass: "text-sex-m" },
  U: { glyph: "?", glyphClass: "text-sex-u font-medium" },
  X: { glyph: "⚥", glyphClass: "text-sex-x" },
};

export interface SectionProps {
  draft: PersonDraft;
  patch: (changes: DraftPatch) => void;
}

/** Sex as chips, the living state and the private flag. */
export const IdentitySection = ({ draft, patch }: SectionProps) => {
  const { t } = useTranslation("persons");
  const sexes = useMemo(
    () =>
      SEXES.map((sex) => ({
        ...SEX_GLYPH[sex],
        label: t(`domain:sex.${sex}`),
        value: sex,
      })),
    [t]
  );
  const living = useMemo(
    () =>
      LIVING_VALUES.map((value) => ({
        label: t(`basics.livingChoice.${value}`),
        value,
      })),
    [t]
  );
  return (
    <FormSection title={t("edit.identity.title")}>
      <ChoiceChips
        label={t("sex")}
        onChange={(sex) => {
          patch({ sex });
        }}
        options={sexes}
        value={draft.sex}
      />
      <ChoiceChips
        label={t("basics.living.label")}
        onChange={(value) => {
          patch({ living: value });
        }}
        options={living}
        value={draft.living}
      />
      <label className="flex items-start gap-3 pt-1">
        <Switch
          checked={draft.isPrivate}
          onCheckedChange={(isPrivate: boolean) => {
            patch({ isPrivate });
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
    </FormSection>
  );
};
