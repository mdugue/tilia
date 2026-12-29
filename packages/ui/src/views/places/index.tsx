import { MapPinIcon, MapPinPlusIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { ActionLabel, Page } from "../../components/page";
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useSnapshot } from "../../state/app";
import { formatRoute, useRoute } from "../../state/router";
import { incompletePlaces } from "./gazetteer/complete";
import { CompletePlacesPage } from "./gazetteer/complete-page";
import { NewPlaceDialog } from "./new-place-dialog";
import { PlaceList, PlaceToolbar, useVisiblePlaces } from "./place-list";
import { PlaceRecord } from "./place-record";

const outsideTree = (): boolean =>
  !document.activeElement?.closest('[role="tree"]');

/** The register: all places as a tree or a flat list, in the full width. */
const PlacesRegister = () => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const places = useVisiblePlaces();
  const [creating, setCreating] = useState(false);
  const lacking = useMemo(
    () => incompletePlaces(snapshot).length > 0,
    [snapshot]
  );
  const create = () => {
    setCreating(true);
  };
  return (
    <Page
      actions={
        <>
          {lacking ? (
            <a
              className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-2 py-1 text-sm"
              href={formatRoute({ part: "complete", view: "places" })}
            >
              <MapPinPlusIcon aria-hidden="true" className="size-4" />
              <ActionLabel>{t("complete.title")}</ActionLabel>
            </a>
          ) : null}
          <CommandButton
            command="list.new"
            data-variant="solid"
            label={t("new.action")}
            run={create}
            // In the tree, letters jump to the place that starts with them.
            when={outsideTree}
          >
            <PlusIcon aria-hidden="true" />
            <ActionLabel>{t("new.action")}</ActionLabel>
          </CommandButton>
        </>
      }
      subtitle={
        places.passed === places.total
          ? t("count", { count: places.total })
          : t("list.count", { shown: places.passed, total: places.total })
      }
      title={t("title")}
      toolbar={
        snapshot.places.size > 0 ? <PlaceToolbar places={places} /> : null
      }
      variant="flush"
    >
      <div className="absolute inset-0 flex flex-col">
        <PlaceList places={places} />
      </div>
      <NewPlaceDialog
        onOpenChange={setCreating}
        open={creating}
        parentId={null}
      />
    </Page>
  );
};

/** Places: the register, one place for reading, and its edit page. */
export const PlacesView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("places");
  const route = useRoute();
  if (route.view === "places" && route.part) {
    return <CompletePlacesPage />;
  }
  if (!open) {
    return <PlacesRegister />;
  }
  const place = snapshot.places.get(open.id);
  if (!place) {
    return <RecordMissing icon={<MapPinIcon />} section="places" />;
  }
  return <PlaceRecord editing={open.edit} key={place.id} place={place} />;
};
