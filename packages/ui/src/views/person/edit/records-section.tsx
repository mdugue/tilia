import { TaskList } from "../../../components/panels/task-list";
import { useTranslation } from "../../../i18n";
import { SourcesSection } from "../sources-section";
import { FormSection } from "./layout";

/**
 * Citations and research tasks. Both write at once (a citation through
 * its own dialog), so they sit with the other immediate parts of the page.
 */
export const RecordsSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <>
      <FormSection
        hint={t("edit.sources.hint")}
        title={t("edit.sources.title")}
      >
        <SourcesSection personId={personId} />
      </FormSection>
      <FormSection hint={t("edit.tasks.hint")} title={t("edit.tasks.title")}>
        <TaskList target={{ id: personId, kind: "person" }} />
      </FormSection>
    </>
  );
};
