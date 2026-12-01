import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { BookOpenIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Page } from "../../components/page";
import { RecordNotFound } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { NewSourceDialog } from "./new-source-dialog";
import { SourceEdit } from "./source-edit";
import { SourceList } from "./source-list";
import { SourcePage, SourcesCrumb } from "./source-page";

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

/**
 * Sources: `#/sources` lists, `#/sources/<id>` reads and
 * `#/sources/<id>/edit` edits one.
 */
export const SourcesView = () => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const id = route.view === "sources" ? route.id : undefined;
  if (!id) {
    return <SourcesRegister />;
  }
  const source = snapshot.sources.get(id);
  if (!source) {
    return <RecordNotFound crumb={<SourcesCrumb />} icon={<BookOpenIcon />} />;
  }
  return route.view === "sources" && route.edit ? (
    <SourceEdit key={source.id} source={source} />
  ) : (
    <SourcePage key={source.id} source={source} />
  );
};
