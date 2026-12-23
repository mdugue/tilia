import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useState } from "react";

import { ExternalLink } from "../../../components/external-link";
import { useTranslation } from "../../../i18n";

const KEY_PAGE = "https://vercel.com/docs/ai-gateway";

/** Asks for the user's own key, which pays for their searches. */
export const KeyForm = ({ onSave }: { onSave: (key: string) => void }) => {
  const { t } = useTranslation("persons");
  const [draft, setDraft] = useState("");
  const key = draft.trim();
  return (
    <form
      className="flex max-w-md flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (key) {
          onSave(key);
        }
      }}
    >
      <Field>
        <FieldLabel>{t("find.key.label")}</FieldLabel>
        <Input
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          spellCheck={false}
          type="password"
          value={draft}
        />
        <FieldDescription>{t("find.key.hint")}</FieldDescription>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!key} type="submit">
          {t("find.key.save")}
        </Button>
        <ExternalLink href={KEY_PAGE} label={t("find.key.where")} />
      </div>
    </form>
  );
};
