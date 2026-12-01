import { FormSection } from "../../../components/form-section";
import { useTranslation } from "../../../i18n";
import { SourcesSection } from "../sources-section";

/**
 * Citations write at once, each through its own dialog, so they sit with
 * the other immediate parts of the page.
 */
export const RecordsSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  return (
    <FormSection hint={t("edit.sources.hint")} title={t("edit.sources.title")}>
      <SourcesSection personId={personId} />
    </FormSection>
  );
};
