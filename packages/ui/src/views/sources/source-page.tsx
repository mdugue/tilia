import type { Source } from "@tilia/core";

import { ActionBar } from "../../components/action-bar";
import { Page } from "../../components/page";
import { RecordEvidence } from "../../components/panels/record-evidence";
import { deleteRecord } from "../../components/record-actions";
import {
  Fact,
  RecordHero,
  RecordLayout,
  RecordSection,
  SectionCrumb,
  useRecordActions,
} from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { flattenGroups, groupSources, sourceOrder } from "./grouping";
import { SourceCitations } from "./source-citations";

/** A source for reading: what it is, where it lies and what it proves. */
export const SourcePage = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const repository = source.repositoryId
    ? snapshot.repositories.get(source.repositoryId)
    : undefined;
  const actions = useRecordActions({
    defaultOrder: () =>
      sourceOrder(
        flattenGroups(
          groupSources(snapshot, { query: "", type: "all" }, locale)
        )
      ),
    id: source.id,
    onDelete: async () => {
      await deleteRecord("source", source.id);
    },
    section: "sources",
  });
  const subtitle = [
    t(`domain:sourceType.${source.type}`),
    repository?.name,
    source.callNumber,
  ]
    .filter(Boolean)
    .join(" · ");
  const address = [repository?.address, repository?.url, repository?.email]
    .filter(Boolean)
    .join("\n");

  return (
    <Page
      actions={<ActionBar actions={actions} label={source.title} />}
      breadcrumb={<SectionCrumb section="sources" />}
      subtitle={t(`domain:sourceType.${source.type}`)}
      title={source.title}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            <RecordSection title={t("sections.details")}>
              <dl className="m-0 flex flex-col gap-3">
                <Fact label={t("fields.type")}>
                  {t(`domain:sourceType.${source.type}`)}
                </Fact>
                <Fact label={t("fields.abbreviation")}>
                  {source.abbreviation}
                </Fact>
                <Fact label={t("fields.author")}>{source.author}</Fact>
                <Fact label={t("fields.publication")}>
                  {source.publication}
                </Fact>
                <Fact label={t("fields.repository")}>{repository?.name}</Fact>
                <Fact label={t("repositories.fields.address")}>{address}</Fact>
                <Fact label={t("fields.callNumber")}>{source.callNumber}</Fact>
                <Fact label={t("fields.note")}>{source.note}</Fact>
              </dl>
            </RecordSection>
            <RecordEvidence
              citations={false}
              target={{ id: source.id, kind: "source" }}
            />
          </>
        }
      >
        <RecordHero subtitle={subtitle} title={source.title} />
        {source.text ? (
          <p className="max-w-prose text-sm leading-relaxed whitespace-pre-line">
            {source.text}
          </p>
        ) : null}
        <SourceCitations sourceId={source.id} />
      </RecordLayout>
    </Page>
  );
};
