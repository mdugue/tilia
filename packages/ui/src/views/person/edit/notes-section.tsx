import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { uuidv7 } from "@urahn/core";
import { PlusIcon, XIcon } from "lucide-react";

import { FormSection } from "../../../components/form-section";
import { IconButton } from "../../../components/icon-button";
import { useTranslation } from "../../../i18n";
import type { SectionProps } from "./identity-section";

/** Research notes as plain text fields; all of it is saved with the page. */
export const NotesSection = ({ draft, patch }: SectionProps) => {
  const { t } = useTranslation("persons");
  return (
    <FormSection hint={t("edit.notes.hint")} title={t("edit.notes.title")}>
      {draft.addedNotes.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {draft.addedNotes.map((entry) => (
            <li className="flex items-start gap-2" key={entry.key}>
              <Textarea
                aria-label={t("panels.notes.body")}
                autoFocus
                autoResize
                className="min-w-0 flex-1"
                onValueChange={(body: string) => {
                  patch({
                    addedNotes: draft.addedNotes.map((added) =>
                      added.key === entry.key ? { ...added, body } : added
                    ),
                  });
                }}
                placeholder={t("panels.notes.placeholder")}
                rows={2}
                value={entry.body}
              />
              <IconButton
                label={t("edit.notes.remove")}
                className="max-md:size-11"
                onClick={() => {
                  patch({
                    addedNotes: draft.addedNotes.filter(
                      (added) => added.key !== entry.key
                    ),
                  });
                }}
              >
                <XIcon aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="-ms-2">
        <Button
          data-variant="ghost"
          onClick={() => {
            patch({
              addedNotes: [...draft.addedNotes, { body: "", key: uuidv7() }],
            });
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("panels.notes.add")}
        </Button>
      </div>
    </FormSection>
  );
};
