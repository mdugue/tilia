import { Button } from "@ui-sdk/react/button";
import type { Sex } from "@urahn/core";
import {
  OutboundMark,
  mutate,
  run,
  useLocale,
  useSnapshot,
  useTranslation,
} from "@urahn/ui/extension";
import {
  CheckIcon,
  EqualNotIcon,
  SearchCheckIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useId } from "react";

import { adoptNotice, noticeCitationOf } from "../research/notice";
import type { ResearchNotice, ResearchRelation } from "../research/types";
import { issueText } from "./issue";
import type { ResearchAsk } from "./machine";
import { Reasons } from "./reasons";

/** The person of the tree a notice is about. */
export interface Whom {
  personId: string;
  /** Set for a relative of the person whose page this is. */
  relative: { name: string; relation: ResearchRelation; sex: Sex } | null;
}

/** Whom a notice is about; the person sought where it does not say. */
export const whomOf = (
  { about }: ResearchNotice,
  ask: ResearchAsk | null,
  personId: string
): Whom => {
  const relative = about === null ? undefined : ask?.brief.relatives[about];
  const relativeId = about === null ? undefined : ask?.relativeIds[about];
  if (!(relative && relativeId)) {
    return { personId, relative: null };
  }
  const { given, sex, surname } = relative.person;
  return {
    personId: relativeId,
    relative: {
      name: [given, surname].filter(Boolean).join(" "),
      relation: relative.relation,
      sex,
    },
  };
};

interface FoundNoticeProps {
  notice: ResearchNotice;
  whom: Whom;
}

/**
 * A notice in a newspaper or a file in an archive that may be about the
 * person or a relative, in the words the portal has for it. It can be cited
 * on whom it is about; what it says of dates and relatives is the reader's
 * to enter. One that is not certain looks so, and says so when it is cited.
 */
export const FoundNotice = ({ notice, whom }: FoundNoticeProps) => {
  const { t } = useTranslation("atelier");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const id = useId();
  const { check, confidence, passage, site } = notice;
  const { personId, relative } = whom;
  const isPossible = confidence === "possible";
  const Heading = isPossible ? "h4" : "h3";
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
          adoptNotice(tx, snapshot, personId, passage, {
            note: isPossible
              ? [t("find.notice.unsettled"), check].filter(Boolean).join(" ")
              : null,
            page,
          })
        ),
      { success: t("find.notice.adopted") }
    );
  };
  const who = relative
    ? t(`find.notice.relative.${confidence}`, {
        name: relative.name,
        relation: t(`find.relation.${relative.relation}`, {
          context: relative.sex,
        }),
      })
    : t(`find.notice.${kind}.${confidence}`);
  return (
    <section
      aria-labelledby={id}
      className={`border-border flex flex-col gap-3 rounded-xl border p-4 ${isPossible ? "border-dashed" : ""}`}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">{who}</span>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <Heading className="m-0 text-base font-semibold" id={id}>
            {issue}
          </Heading>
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
      <Reasons
        icon={SearchCheckIcon}
        label={t("find.notice.check")}
        reasons={check ? [t("find.notice.next", { check })] : []}
        tone="text-muted-foreground"
      />
      {isCited ? (
        <p className="text-muted-foreground m-0 text-sm">
          {relative
            ? t("find.notice.relative.cited", { name: relative.name })
            : t("find.notice.cited")}
        </p>
      ) : (
        <div>
          <Button
            aria-label={t("find.notice.adoptLabel", { issue })}
            data-variant={isPossible ? "secondary" : undefined}
            onClick={adopt}
          >
            {relative
              ? t("find.notice.relative.adopt", { name: relative.name })
              : t("find.notice.adopt")}
          </Button>
        </div>
      )}
    </section>
  );
};
