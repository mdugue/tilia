import { deletePerson } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Trash2Icon } from "lucide-react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { run } from "../../../lib/run";
import { mutate } from "../../../state/app";
import { navigate } from "../../../state/router";
import { FormSection } from "./layout";

/** Asks, deletes the person and returns to the register. */
export const useDeletePerson = (personId: string): (() => Promise<void>) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  return async () => {
    const agreed = await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("common:actions.delete"),
      description: t("header.deleteDescription"),
      title: t("header.deleteTitle", { name: labels.person(personId) }),
    });
    if (!agreed) {
      return;
    }
    const done = await run(
      async () => {
        await mutate((tx) => {
          deletePerson(tx, personId);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      navigate({ view: "persons" }, { force: true, replace: true });
    }
  };
};

/** The destructive end of the edit page. */
export const DangerSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const remove = useDeletePerson(personId);
  return (
    <FormSection hint={t("edit.danger.hint")} title={t("edit.danger.title")}>
      <div>
        <Button
          data-variant="destructive"
          onClick={() => {
            void remove();
          }}
        >
          <Trash2Icon aria-hidden="true" />
          {t("header.delete")}
        </Button>
      </div>
    </FormSection>
  );
};
