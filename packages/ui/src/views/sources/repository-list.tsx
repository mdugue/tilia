import { deleteRepository } from "@tilia/core";
import type { Repository } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { LandmarkIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { listRepositories } from "./grouping";
import type { RepositoryEntry } from "./grouping";
import { RepositoryDialog } from "./repository-dialog";

const HTTP_URL = /^https?:\/\//iu;

const ContactLine = ({ repository }: { repository: Repository }) => {
  const href = repository.url && HTTP_URL.test(repository.url);
  return (
    <span className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
      {repository.url && href ? (
        <a
          className="text-primary no-underline hover:underline"
          href={repository.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {repository.url}
        </a>
      ) : (
        <span>{repository.url}</span>
      )}
      {repository.email ? (
        <a
          className="text-primary no-underline hover:underline"
          href={`mailto:${repository.email}`}
        >
          {repository.email}
        </a>
      ) : null}
      {repository.phone ? <span>{repository.phone}</span> : null}
    </span>
  );
};

interface RepositoryCardProps {
  entry: RepositoryEntry;
  onEdit: (repository: Repository) => void;
  onDelete: (entry: RepositoryEntry) => void;
}

const RepositoryCard = ({ entry, onEdit, onDelete }: RepositoryCardProps) => {
  const { t } = useTranslation("sources");
  const { repository } = entry;
  return (
    <li className="border-border flex items-start gap-1 border-b py-2 ps-4 pe-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{repository.name}</span>
        {repository.address ? (
          <span className="text-muted-foreground text-xs whitespace-pre-line">
            {repository.address}
          </span>
        ) : null}
        <ContactLine repository={repository} />
        {repository.note ? (
          <span className="text-sm whitespace-pre-line">{repository.note}</span>
        ) : null}
        <span className="text-muted-foreground text-xs">
          {t("repositories.sourceCount", { count: entry.sourceCount })}
        </span>
      </div>
      <Button
        aria-label={t("repositories.editNamed", { name: repository.name })}
        data-variant="ghost"
        onClick={() => {
          onEdit(repository);
        }}
      >
        <PencilIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={t("repositories.deleteNamed", { name: repository.name })}
        data-variant="ghost"
        onClick={() => {
          onDelete(entry);
        }}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </li>
  );
};

/** `"new"` creates an archive, a row edits it, `null` closes the dialog. */
type Editing = Repository | "new" | null;

/** The archives (repositories) holding the sources, with full editing. */
export const RepositoryList = () => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const [editing, setEditing] = useState<Editing>(null);
  const entries = useMemo(
    () => listRepositories(snapshot, locale),
    [snapshot, locale]
  );

  const remove = async (entry: RepositoryEntry) => {
    const agreed = await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("common:actions.delete"),
      description: t("repositories.delete.description", {
        count: entry.sourceCount,
      }),
      title: t("repositories.delete.title", { name: entry.repository.name }),
    });
    if (agreed) {
      await run(
        async () => {
          await mutate((tx) => {
            deleteRepository(tx, entry.repository.id);
          });
        },
        { success: t("common:feedback.deleted") }
      );
    }
  };

  return (
    <>
      <div className="border-border flex shrink-0 items-center gap-2 border-b px-3 py-2">
        <span className="text-muted-foreground flex-1 text-xs">
          {t("repositories.count", { count: entries.length })}
        </span>
        <Button
          onClick={() => {
            setEditing("new");
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("repositories.new")}
        </Button>
      </div>
      <div className="tilia-scroll min-h-0 flex-1">
        {entries.length === 0 ? (
          <EmptyState
            description={t("repositories.empty.description")}
            icon={<LandmarkIcon />}
            title={t("repositories.empty.title")}
          />
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {entries.map((entry) => (
              <RepositoryCard
                entry={entry}
                key={entry.repository.id}
                onDelete={(target) => {
                  void remove(target);
                }}
                onEdit={setEditing}
              />
            ))}
          </ul>
        )}
      </div>
      <RepositoryDialog
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
          }
        }}
        open={editing !== null}
        repository={editing === "new" ? null : editing}
      />
    </>
  );
};
