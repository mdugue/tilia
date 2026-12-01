import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Page } from "../../components/page";
import { RecordNotFound } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { NewPlaceDialog } from "./new-place-dialog";
import { PlaceEdit } from "./place-edit";
import { PlaceList } from "./place-list";
import { PlacePage, PlacesCrumb } from "./place-page";

/** The register: all places as a tree or a flat list, in the full width. */
const PlacesRegister = () => {
  const { t } = useTranslation("places");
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
      subtitle={t("count", { count: snapshot.places.size })}
      title={t("title")}
      variant="flush"
    >
      <div className="absolute inset-0 flex flex-col">
        <PlaceList />
      </div>
      <NewPlaceDialog
        onOpenChange={setCreating}
        open={creating}
        parentId={null}
      />
    </Page>
  );
};

/**
 * Places: `#/places` lists, `#/places/<id>` reads and
 * `#/places/<id>/edit` edits one.
 */
export const PlacesView = () => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const id = route.view === "places" ? route.id : undefined;
  if (!id) {
    return <PlacesRegister />;
  }
  const place = snapshot.places.get(id);
  if (!place) {
    return <RecordNotFound crumb={<PlacesCrumb />} icon={<MapPinIcon />} />;
  }
  return route.view === "places" && route.edit ? (
    <PlaceEdit key={place.id} place={place} />
  ) : (
    <PlacePage key={place.id} place={place} />
  );
};
