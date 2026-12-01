import { Button } from "@ui-sdk/react/button";
import { Trash2Icon } from "lucide-react";

import { askDeletePerson } from "../../../components/person-actions";
import { useTranslation } from "../../../i18n";
import { FormSection } from "./layout";

/** The destructive end of the edit page. */
export const DangerSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <FormSection hint={t("edit.danger.hint")} title={t("edit.danger.title")}>
      <div>
        <Button
          data-variant="destructive"
          onClick={() => {
            void askDeletePerson(personId);
          }}
        >
          <Trash2Icon aria-hidden="true" />
          {t("header.delete")}
        </Button>
      </div>
    </FormSection>
  );
};
