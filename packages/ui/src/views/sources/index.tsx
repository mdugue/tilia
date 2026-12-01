import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { BookOpenIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Page } from "../../components/page";
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { NewSourceDialog } from "./new-source-dialog";
import { SourceEdit } from "./source-edit";
import { SourceList } from "./source-list";
import { SourcePage } from "./source-page";

/** The register: every source, grouped by archive, in the full width. */
const SourcesRegister = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const [creating, setCreating] = useState(false);
  const create = () => {
    setCreating(true);
  };
  useShortcut("n", create, { description: t("new.action") });
  return (
    <Page
      actions={
        <Button aria-keyshortcuts="N" data-variant="solid" onClick={create}>
          <PlusIcon aria-hidden="true" />
          {t("new.action")}
        </Button>
      }
      subtitle={t("subtitle", {
        citations: snapshot.citations.size,
        sources: snapshot.sources.size,
      })}
      title={t("title")}
      variant="flush"
    >
      <div className="absolute inset-0 flex flex-col">
        <SourceList />
      </div>
      <NewSourceDialog onOpenChange={setCreating} open={creating} />
    </Page>
  );
};

/** Sources: the register, one source for reading, and its edit page. */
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
  return open.edit ? (
    <SourceEdit source={source} />
  ) : (
    <SourcePage source={source} />
  );
};
