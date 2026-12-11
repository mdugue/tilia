import { Button } from "@ui-sdk/react/button";
import { removeKeptDetails } from "@urahn/core";
import { ArchiveIcon, EyeIcon, Trash2Icon } from "lucide-react";

import { KeptList } from "../../components/kept-list";
import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import type { KeptSummary } from "../../lib/kept-structures";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";

interface KeptDetailsProps {
  groups: readonly KeptSummary[];
  total: number;
  ignored: boolean;
  onToggleIgnored: () => void;
}

/**
 * What GEDCOM files brought along that Urahn keeps without showing it: a
 * quiet card above the findings, to leave as it is or to remove.
 */
export const KeptDetails = ({
  groups,
  total,
  ignored,
  onToggleIgnored,
}: KeptDetailsProps) => {
  const { t } = useTranslation("sanity");
  const snapshot = useSnapshot();
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("kept.remove"),
      description: t("kept.removeDescription", { count: total }),
      destructive: true,
      title: t("kept.removeTitle"),
    });
    if (!agreed) {
      return;
    }
    await run(
      async () => {
        await mutate((tx) => {
          removeKeptDetails(tx, snapshot);
        });
      },
      { success: t("kept.removed") }
    );
  };
  return (
    <article
      aria-label={t("kept.title", { count: total })}
      className={`border-border bg-elevated flex flex-col gap-2 rounded-lg border p-3 ${ignored ? "opacity-60" : ""}`}
    >
      <div className="flex items-start gap-2">
        <ArchiveIcon
          aria-hidden="true"
          className="text-muted-foreground mt-0.5 size-4 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-balance">
            {t("kept.title", { count: total })}
          </h3>
          <p className="text-muted-foreground text-sm text-pretty">
            {t("kept.detail")}
          </p>
        </div>
      </div>
      <div className="text-muted-foreground text-sm">
        <KeptList groups={groups} />
      </div>
      <div className="flex flex-wrap gap-1">
        <Button onClick={remove}>
          <Trash2Icon aria-hidden="true" />
          {t("kept.remove")}
        </Button>
        <Button data-variant="ghost" onClick={onToggleIgnored}>
          {ignored ? <EyeIcon aria-hidden="true" /> : null}
          {ignored ? t("actions.restore") : t("kept.keep")}
        </Button>
      </div>
    </article>
  );
};
