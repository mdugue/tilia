import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";

import { TextValue } from "../../../components/record-field";
import { useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import type { PersonDraft } from "../edit/draft";
import type { DraftProps } from "./kin";

interface LineageProps extends DraftProps {
  stored: PersonDraft;
  /** The line is there: the person founds one, or the field was asked for. */
  open: boolean;
  /** The field was just asked for, so the cursor starts in it. */
  autoFocus: boolean;
}

/**
 * The line of the family that begins with this person, as one line of the
 * head: "Begründet die Linie Hamburg". Reading: there only when the person
 * founds one. Editing: the name is a field in the same place; a person
 * without a line gets it from "Linie" among the ways to add something.
 */
export const Lineage = ({
  draft,
  patch,
  stored,
  open,
  autoFocus,
}: LineageProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  return (
    // Closed, it takes no room in the head's column: the gap before it is
    // taken back here and stands inside the panel instead.
    <Collapsible className="-mt-2" open={open}>
      <CollapsiblePanel>
        <div className="pt-2">
          <div className="text-sm" data-slot="record-inline">
            <span className="text-muted-foreground me-1.5">
              {t("lineage.founds")}
            </span>
            <TextValue
              autoFocus={autoFocus}
              className="w-48"
              label={t("lineage.name")}
              onChange={(lineage) => {
                patch({ lineage });
              }}
              saved={stored.lineage}
              value={editing ? draft.lineage : stored.lineage}
            />
          </div>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};
