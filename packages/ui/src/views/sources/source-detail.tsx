import { deleteSource } from "@tilia/core";
import type { Source } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, Trash2Icon } from "lucide-react";

import { Section } from "../../components/page";
import { MediaStrip } from "../../components/panels/media-strip";
import { NoteList } from "../../components/panels/note-list";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { SourceCitations } from "./source-citations";
import { SourceForm } from "./source-form";

/** Right pane: one source, its findings, media and notes. */
export const SourceDetail = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const target = { id: source.id, kind: "source" } as const;
  const repository = source.repositoryId
    ? snapshot.repositories.get(source.repositoryId)
    : undefined;

  const remove = async () => {
    const agreed = await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("common:actions.delete"),
      description: t("delete.description", {
        count: snapshot.citationsBySource.get(source.id)?.length ?? 0,
      }),
      title: t("delete.title", { title: source.title }),
    });
    if (!agreed) {
      return;
    }
    const done = await run(
      async () => {
        await mutate((tx) => {
          deleteSource(tx, source.id);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      navigate({ view: "sources" });
    }
  };

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-4 md:px-6 md:py-5">
      <header className="flex items-start gap-2">
        <a
          aria-label={t("common:actions.back")}
          className="hover:bg-muted -ms-2 flex size-11 shrink-0 items-center justify-center rounded-md md:hidden"
          href="#/sources"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </a>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">
            {source.title}
          </h2>
          <p className="text-muted-foreground truncate text-xs">
            {[
              t(`domain:sourceType.${source.type}`),
              repository?.name,
              source.callNumber,
            ]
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
      <Section title={t("sections.details")}>
        <div className="border-border bg-elevated rounded-lg border p-4">
          <SourceForm
            key={`${source.id}:${source.updatedAt}`}
            source={source}
          />
        </div>
      </Section>
      <SourceCitations sourceId={source.id} />
      <Section title={t("registers:panels.media")}>
        <MediaStrip target={target} />
      </Section>
      <Section title={t("registers:panels.notes")}>
        <NoteList target={target} />
      </Section>
    </article>
  );
};
