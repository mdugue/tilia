import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Page } from "../../components/page";
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { NewPlaceDialog } from "./new-place-dialog";
import { PlaceEdit } from "./place-edit";
import { PlaceList } from "./place-list";
import { PlacePage } from "./place-page";

const outsideTree = (): boolean =>
  !document.activeElement?.closest('[role="tree"]');

/** The register: all places as a tree or a flat list, in the full width. */
const PlacesRegister = () => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const [creating, setCreating] = useState(false);
  const create = () => {
    setCreating(true);
  };
  useShortcut("n", create, {
    description: t("new.action"),
    // In the tree, letters jump to the place that starts with them.
    when: outsideTree,
  });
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

/** Places: the register, one place for reading, and its edit page. */
export const PlacesView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("places");
  if (!open) {
    return <PlacesRegister />;
  }
  const place = snapshot.places.get(open.id);
  if (!place) {
    return <RecordMissing icon={<MapPinIcon />} section="places" />;
  }
  return open.edit ? <PlaceEdit place={place} /> : <PlacePage place={place} />;
};
