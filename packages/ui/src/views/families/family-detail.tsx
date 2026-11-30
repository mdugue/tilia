import { deleteFamily, families } from "@tilia/core";
import type { FamilyType } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeftIcon, Trash2Icon, UsersRoundIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { useFamilyLabel } from "../../components/editors/family-label";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../components/editors/family-plan";
import { OptionSelect } from "../../components/editors/form-parts";
import { EmptyState, Section } from "../../components/page";
import { CitationList } from "../../components/panels/citation-list";
import { MediaStrip } from "../../components/panels/media-strip";
import { NoteList } from "../../components/panels/note-list";
import { TaskList } from "../../components/panels/task-list";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { ChildrenCard } from "./children-card";
import { FamilyEvents } from "./family-events";
import { useFamilyTypeOptions } from "./new-family-dialog";
import { PartnersCard } from "./partners-card";

interface FamilyDetailProps {
  familyId: string;
  /** Back to the register. */
  onClose: () => void;
  /** Full-screen stacked layout with a back button. */
  mobile?: boolean;
}

interface DetailHeaderProps extends FamilyDetailProps {
  title: string;
}

const DetailHeader = ({ title, onClose, mobile }: DetailHeaderProps) => {
  const { t } = useTranslation("families");
  const Icon = mobile ? ArrowLeftIcon : XIcon;
  const close = (
    <button
      aria-label={t(mobile ? "common:actions.back" : "common:actions.close")}
      className="hover:bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg md:size-8"
      onClick={onClose}
      type="button"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
  return (
    <header className="border-border bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b px-3 py-2">
      {mobile ? close : null}
      <h2 className="min-w-0 flex-1 truncate font-semibold tracking-tight">
        {title}
      </h2>
      {mobile ? null : close}
    </header>
  );
};

const FamilyBody = ({ familyId, onClose }: FamilyDetailProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const types = useFamilyTypeOptions();
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const family = snapshot.families.get(familyId);
  const target = { id: familyId, kind: "family" } as const;

  const setType = async (type: FamilyType) => {
    await run(async () => {
      await mutate((tx) => {
        tx.update(families, familyId, { type });
      });
    });
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("detail.delete.description"),
      title: t("detail.delete.title"),
    });
    if (!agreed) {
      return;
    }
    const done = await run(
      async () => {
        await mutate((tx) => {
          deleteFamily(tx, familyId);
        });
        return true;
      },
      { success: t("common:feedback.deleted") }
    );
    if (done) {
      onClose();
    }
  };

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <Section title={t("detail.partners")}>
        <PartnersCard familyId={familyId} onLink={setRequest} />
        <OptionSelect
          label={t("detail.type")}
          onChange={(type) => {
            void setType(type);
          }}
          options={types}
          value={family?.type ?? "unknown"}
        />
      </Section>
      <FamilyEvents familyId={familyId} />
      <Section title={t("detail.children")}>
        <ChildrenCard familyId={familyId} onLink={setRequest} />
      </Section>
      <Section title={t("detail.media")}>
        <MediaStrip target={target} />
      </Section>
      <Section title={t("detail.sources")}>
        <CitationList target={target} />
      </Section>
      <Section title={t("detail.notes")}>
        <NoteList target={target} />
      </Section>
      <Section title={t("detail.tasks")}>
        <TaskList target={target} />
      </Section>
      <div className="border-border border-t pt-4">
        <Button
          data-variant="ghost"
          onClick={() => {
            void remove();
          }}
        >
          <Trash2Icon aria-hidden="true" className="text-destructive" />
          <span className="text-destructive">{t("detail.delete.action")}</span>
        </Button>
      </div>
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </div>
  );
};

/** Everything about one family: partners, events, children, evidence. */
export const FamilyDetail = (props: FamilyDetailProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const exists = snapshot.families.has(props.familyId);
  return (
    <section
      aria-label={t("detail.label")}
      className="tilia-scroll flex h-full min-h-0 flex-col"
    >
      <DetailHeader
        {...props}
        title={exists ? familyLabel(props.familyId) : t("detail.label")}
      />
      {exists ? (
        <FamilyBody {...props} />
      ) : (
        <EmptyState
          description={t("common:errors.notFound")}
          icon={<UsersRoundIcon />}
          title={t("detail.notFound")}
        />
      )}
    </section>
  );
};
