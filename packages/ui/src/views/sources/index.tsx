import { BookOpenIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { ActionLabel, Page } from "../../components/page";
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useSnapshot } from "../../state/app";
import { NewSourceDialog } from "./new-source-dialog";
import { SourceList, SourceToolbar, useVisibleSources } from "./source-list";
import { SourceRecord } from "./source-record";

/** The register: every source, grouped by archive, in the full width. */
const SourcesRegister = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const sources = useVisibleSources();
  const [creating, setCreating] = useState(false);
  const create = () => {
    setCreating(true);
  };
  return (
    <Page
      actions={
        <CommandButton
          command="list.new"
          data-variant="solid"
          label={t("new.action")}
          run={create}
        >
          <PlusIcon aria-hidden="true" />
          <ActionLabel>{t("new.action")}</ActionLabel>
        </CommandButton>
      }
      subtitle={t("subtitle", {
        citations: snapshot.citations.size,
        sources: snapshot.sources.size,
      })}
      title={t("title")}
      toolbar={
        snapshot.sources.size > 0 ? <SourceToolbar sources={sources} /> : null
      }
      variant="flush"
    >
      <div className="absolute inset-0 flex flex-col">
        <SourceList sources={sources} />
      </div>
      <NewSourceDialog onOpenChange={setCreating} open={creating} />
    </Page>
  );
};

/** Sources: the register and the page of one source, read or edited. */
export const SourcesView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("sources");
  if (!open) {
    return <SourcesRegister />;
  }
  const source = snapshot.sources.get(open.id);
  if (!source) {
    return <RecordMissing icon={<BookOpenIcon />} section="sources" />;
  }
  return <SourceRecord editing={open.edit} key={source.id} source={source} />;
};
