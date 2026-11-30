import { formatName } from "@tilia/core";
import type { PersonName } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { PlusIcon, StarIcon } from "lucide-react";
import { useState } from "react";

import { NameDialog } from "../../components/editors/name-dialog";
import { Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";

interface NameRowProps {
  name: PersonName;
  onEdit: (nameId: string) => void;
}

const NameRow = ({ name, onEdit }: NameRowProps) => {
  const { t } = useTranslation("persons");
  const extras = [
    name.callName ? t("names.called", { name: name.callName }) : "",
    name.nickname ? `„${name.nickname}“` : "",
    name.language ?? "",
  ].filter(Boolean);
  return (
    <li>
      <button
        className="hover:bg-muted flex w-full flex-col rounded-md px-2 py-1.5 text-start"
        onClick={() => {
          onEdit(name.id);
        }}
        type="button"
      >
        <span className="flex w-full items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-medium">
            {formatName(name) || t("common:unnamed")}
          </span>
          {name.isPrimary ? (
            <StarIcon
              aria-label={t("name.primary")}
              className="text-primary size-3.5 shrink-0 fill-current"
            />
          ) : null}
          <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-px text-xs">
            {t(`domain:nameType.${name.type}`)}
          </span>
        </span>
        {extras.length > 0 ? (
          <span className="text-muted-foreground text-xs">
            {extras.join(" · ")}
          </span>
        ) : null}
      </button>
    </li>
  );
};

/** All name variants of a person; the primary one is marked. */
export const NamesSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const names = useSnapshot().namesByPerson.get(personId) ?? [];
  const [editor, setEditor] = useState<{ nameId?: string } | null>(null);
  return (
    <Section
      actions={
        <Button
          aria-label={t("names.add")}
          data-variant="ghost"
          onClick={() => {
            setEditor({});
          }}
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      }
      title={t("names.title")}
    >
      {names.length === 0 ? (
        <p className="text-muted-foreground px-2 text-sm">{t("names.empty")}</p>
      ) : (
        <ul className="border-border bg-elevated flex flex-col rounded-lg border p-1">
          {names.map((name) => (
            <NameRow
              key={name.id}
              name={name}
              onEdit={(nameId) => {
                setEditor({ nameId });
              }}
            />
          ))}
        </ul>
      )}
      <NameDialog
        nameId={editor?.nameId}
        onOpenChange={(open) => {
          if (!open) {
            setEditor(null);
          }
        }}
        open={editor !== null}
        personId={personId}
      />
    </Section>
  );
};
