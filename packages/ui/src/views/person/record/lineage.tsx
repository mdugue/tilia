import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";

import { TextValue } from "../../../components/record-field";
import { useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import type { PersonDraft } from "../edit/draft";
import type { DraftProps } from "./kin";

interface LineageProps extends DraftProps {
  stored: PersonDraft;
  /** The field was asked for on this page, so it is there while empty. */
  asked: boolean;
}

/**
 * The line of the family that begins with this person, as one line of the
 * head: "Begründet die Linie Hamburg". Reading: there only when the person
 * founds one. Editing: the name is a field in the same place; a person
 * without a line gets it from "Linie" among the ways to add something.
 */
export const Lineage = ({ draft, patch, stored, asked }: LineageProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const open = editing
    ? asked || stored.lineage !== "" || draft.lineage !== ""
    : stored.lineage !== "";
  return (
    <Collapsible open={open}>
      <CollapsiblePanel>
        <div className="text-sm" data-slot="record-inline">
          <span className="text-muted-foreground me-1.5">
            {t("lineage.founds")}
          </span>
          <TextValue
            autoFocus={asked && draft.lineage === ""}
            className="w-48"
            label={t("lineage.name")}
            onChange={(lineage) => {
              patch({ lineage });
            }}
            saved={stored.lineage}
            value={editing ? draft.lineage : stored.lineage}
          />
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};
