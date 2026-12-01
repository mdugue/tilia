import { Button } from "@ui-sdk/react/button";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { PaneSwap } from "../../components/morph";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { NewPlaceDialog } from "./new-place-dialog";
import { PlaceBrowser } from "./place-browser";
import { PlaceDetail } from "./place-detail";

/** Place register: hierarchy on the left, the selected place on the right. */
export const PlacesView = () => {
  const { t } = useTranslation("places");
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const [creating, setCreating] = useState(false);
  const selectedId = route.view === "places" ? (route.id ?? null) : null;
  const place = selectedId ? snapshot.places.get(selectedId) : undefined;
  const showBrowser = !(isMobile && place);
  const showDetail = !isMobile || place !== undefined;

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
      subtitle={t("count", { count: snapshot.places.size })}
      title={t("title")}
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        {showBrowser ? (
          <aside className="border-border flex w-full min-w-0 flex-col md:w-88 md:shrink-0 md:border-e">
            <PlaceBrowser selectedId={place?.id ?? null} />
          </aside>
        ) : null}
        {showDetail ? (
          <PaneSwap key={place ? "place" : "none"}>
            <div className="tilia-scroll min-w-0 flex-1">
              {place ? (
                <PlaceDetail place={place} />
              ) : (
                <EmptyState
                  description={t("select.description")}
                  icon={<MapPinIcon />}
                  title={
                    selectedId ? t("common:errors.notFound") : t("select.title")
                  }
                />
              )}
            </div>
          </PaneSwap>
        ) : null}
      </div>
      <NewPlaceDialog
        onOpenChange={setCreating}
        open={creating}
        parentId={place?.id ?? null}
      />
    </Page>
  );
};
