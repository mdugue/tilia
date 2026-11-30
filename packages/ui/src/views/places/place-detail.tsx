import { deletePlace, placeLabel } from "@tilia/core";
import type { Place } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, Trash2Icon } from "lucide-react";

import { Section } from "../../components/page";
import { CitationList } from "../../components/panels/citation-list";
import { MediaStrip } from "../../components/panels/media-strip";
import { NoteList } from "../../components/panels/note-list";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { PlaceEvents } from "./place-events";
import { PlaceForm } from "./place-form";
import { PlaceMap } from "./place-map";
import { PlaceNames } from "./place-names";

/** Right pane: everything known about one place, editable in place. */
export const PlaceDetail = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const target = { id: place.id, kind: "place" } as const;
  const parentPath = placeLabel(snapshot, place.parentId);

  const remove = async () => {
    const agreed = await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("common:actions.delete"),
      description: t("delete.description", {
        children: snapshot.placeChildren.get(place.id)?.length ?? 0,
        events: snapshot.eventsByPlace.get(place.id)?.length ?? 0,
      }),
      title: t("delete.title", { name: place.name }),
    });
    if (!agreed) {
      return;
    }
    const done = await run(
      async () => {
        await mutate((tx) => {
          deletePlace(tx, place.id, place.parentId);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      navigate(
        place.parentId
          ? { id: place.parentId, view: "places" }
          : { view: "places" }
      );
    }
  };

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-4 md:px-6 md:py-5">
      <header className="flex items-start gap-2">
        <a
          aria-label={t("common:actions.back")}
          className="hover:bg-muted -ms-2 flex size-11 shrink-0 items-center justify-center rounded-md md:hidden"
          href="#/places"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </a>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-tight">
            {place.name}
          </h2>
          <p className="text-muted-foreground truncate text-xs">
            {[t(`domain:placeType.${place.type}`), parentPath]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <Button
          data-variant="destructive"
          onClick={() => {
            void remove();
          }}
        >
          <Trash2Icon aria-hidden="true" />
          {t("common:actions.delete")}
        </Button>
      </header>
      <PlaceMap place={place} />
      <Section title={t("sections.details")}>
        <div className="border-border bg-elevated rounded-lg border p-4">
          <PlaceForm key={`${place.id}:${place.updatedAt}`} place={place} />
        </div>
      </Section>
      <PlaceNames placeId={place.id} />
      <PlaceEvents key={place.id} placeId={place.id} />
      <Section title={t("registers:panels.citations")}>
        <CitationList target={target} />
      </Section>
      <Section title={t("registers:panels.notes")}>
        <NoteList target={target} />
      </Section>
      <Section title={t("registers:panels.media")}>
        <MediaStrip target={target} />
      </Section>
    </article>
  );
};
