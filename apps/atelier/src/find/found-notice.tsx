import { Button } from "@ui-sdk/react/button";
import {
  OutboundMark,
  mutate,
  run,
  useLocale,
  useSnapshot,
  useTranslation,
} from "@urahn/ui/extension";
import { CheckIcon, EqualNotIcon, TriangleAlertIcon } from "lucide-react";
import { useId } from "react";

import { adoptNotice, noticeCitationOf } from "../research/notice";
import type { ResearchNotice } from "../research/types";
import { issueText } from "./issue";
import { Reasons } from "./reasons";

interface FoundNoticeProps {
  notice: ResearchNotice;
  personId: string;
}

/**
 * A notice in a newspaper or a file in an archive that may be about the
 * person, in the words the portal has for it. It can be cited on the person; what it says of
 * dates and relatives is the reader's to enter.
 */
export const FoundNotice = ({ notice, personId }: FoundNoticeProps) => {
  const { t } = useTranslation("atelier");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const id = useId();
  const { passage, site } = notice;
  const issue = issueText(passage, locale);
  const { kind } = passage;
  const page =
    kind === "newspaper" && passage.page
      ? t("find.notice.page", { page: passage.page })
      : passage.page;
  const isCited = noticeCitationOf(snapshot, personId, passage) !== null;
  const adopt = async () => {
    await run(
      async () =>
        await mutate((tx) =>
          adoptNotice(tx, snapshot, personId, passage, page)
        ),
      { success: t("find.notice.adopted") }
    );
  };
  return (
    <section
      aria-labelledby={id}
      className="border-border flex flex-col gap-3 rounded-xl border p-4"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">
          {t(`find.notice.${kind}.${notice.confidence}`)}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h3 className="m-0 text-base font-semibold" id={id}>
            {issue}
          </h3>
          <a
            aria-label={[site, page].filter(Boolean).join(", ")}
            className="text-primary inline-flex items-center gap-1 text-sm no-underline hover:underline"
            href={passage.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            {page ?? site}
            <OutboundMark />
          </a>
        </div>
      </div>
      <blockquote
        className="border-border m-0 border-s-2 ps-3 text-sm wrap-anywhere"
        lang="de"
      >
        {passage.text}
      </blockquote>
      <p className="text-muted-foreground m-0 text-xs">
        {t(`find.notice.${kind}.wording`, { site })}
      </p>
      <Reasons
        icon={CheckIcon}
        label={t("find.agrees")}
        reasons={notice.agrees}
        tone="text-primary"
      />
      <Reasons
        icon={EqualNotIcon}
        label={t("find.differs")}
        reasons={notice.differs}
        tone="text-muted-foreground"
      />
      <Reasons
        icon={TriangleAlertIcon}
        label={t("find.objections")}
        reasons={notice.objections}
        tone="text-warning"
      />
      {isCited ? (
        <p className="text-muted-foreground m-0 text-sm">
          {t("find.notice.cited")}
        </p>
      ) : (
        <div>
          <Button
            aria-label={t("find.notice.adoptLabel", { issue })}
            onClick={adopt}
          >
            {t("find.notice.adopt")}
          </Button>
        </div>
      )}
    </section>
  );
};
