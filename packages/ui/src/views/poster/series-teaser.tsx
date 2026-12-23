import { MailsIcon } from "lucide-react";

import { useTranslation } from "../../i18n";

/**
 * What cards will be able to do later (D-161): one card for each of many
 * persons. It stands where the choice between one and many will be, and is
 * no button, since there is nothing behind it yet.
 */
export const SeriesTeaser = () => {
  const { t } = useTranslation("poster");
  return (
    <div className="border-border flex items-start gap-3 rounded-xl border border-dashed p-3 text-sm">
      <MailsIcon
        aria-hidden="true"
        className="text-muted-foreground mt-0.5 size-4 shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 font-medium">
          {t("series.title")}
          <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-[0.6875rem] leading-4 font-medium">
            {t("series.planned")}
          </span>
        </span>
        <span className="text-muted-foreground text-pretty">
          {t("series.text")}
        </span>
      </span>
    </div>
  );
};
