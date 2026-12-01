import { Button } from "@ui-sdk/react/button";
import { BookOpenIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { PaneSwap } from "../../components/morph";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { NewSourceDialog } from "./new-source-dialog";
import { SourceBrowser } from "./source-browser";
import { SourceDetail } from "./source-detail";

/** Evidence register: sources by archive → citations. */
export const SourcesView = () => {
  const { t } = useTranslation("sources");
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const [creating, setCreating] = useState(false);
  const selectedId = route.view === "sources" ? (route.id ?? null) : null;
  const source = selectedId ? snapshot.sources.get(selectedId) : undefined;
  const showBrowser = !(isMobile && source);
  const showDetail = !isMobile || source !== undefined;

  return (
    <Page
      actions={
        <Button
          data-variant="solid"
          onClick={() => {
            setCreating(true);
          }}
        >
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
      <div className="absolute inset-0 flex">
        {showBrowser ? (
          <aside className="border-border flex w-full min-w-0 flex-col md:w-88 md:shrink-0 md:border-e">
            <SourceBrowser selectedId={source?.id ?? null} />
          </aside>
        ) : null}
        {showDetail ? (
          <PaneSwap key={source?.id ?? "none"}>
            <div className="tilia-scroll min-w-0 flex-1">
              {source ? (
                <SourceDetail source={source} />
              ) : (
                <EmptyState
                  description={t("select.description")}
                  icon={<BookOpenIcon />}
                  title={
                    selectedId ? t("common:errors.notFound") : t("select.title")
                  }
                />
              )}
            </div>
          </PaneSwap>
        ) : null}
      </div>
      <NewSourceDialog onOpenChange={setCreating} open={creating} />
    </Page>
  );
};
