import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Input } from "@ui-sdk/react/input";
import { toast } from "@ui-sdk/react/toast";
import { META_KEYS } from "@urahn/core";
import {
  CopyIcon,
  FileInputIcon,
  LinkIcon,
  LockIcon,
  MailIcon,
  ShareIcon,
} from "lucide-react";
import { useState } from "react";

import { TextAreaField, TextField } from "../../components/editors/form-parts";
import { ActionLabel, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { usePlatform, useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { AnswersPage, useAnswers } from "./answers";
import {
  answerPageUrl,
  encodeSheet,
  QUESTION_IDS,
  readAnswerFile,
} from "./sheet";
import type { QuestionId, QuestionSheet } from "./sheet";

const FIRST_CHOSEN: readonly QuestionId[] = [
  "childhood",
  "work",
  "character",
  "story",
  "memory",
  "photos",
];

/** Opens an answers file and shows it as a draft. */
const useOpenAnswers = () => {
  const { t } = useTranslation("memories");
  const platform = usePlatform();
  return async () => {
    await run(async () => {
      const [picked] = await platform.files.pickFile({ extensions: ["json"] });
      if (!picked) {
        return;
      }
      const file = readAnswerFile(picked.bytes);
      if (!file) {
        toast.error(t("compose.notAnswers"));
        return;
      }
      useAnswers.setState({ file });
      navigate({ edit: true, id: "answers", view: "memories" });
    });
  };
};

const LinkBox = ({ link, sheet }: { link: string; sheet: QuestionSheet }) => {
  const { t } = useTranslation("memories");
  const mail = `mailto:?subject=${encodeURIComponent(t("compose.mailSubject", { about: sheet.about }))}&body=${encodeURIComponent(
    t("compose.mailBody", {
      about: sheet.about,
      from: sheet.from,
      link,
      to: sheet.to,
    })
  )}`;
  return (
    <div className="bg-accent-soft flex flex-col gap-2 rounded-xl p-3">
      <Input
        aria-label={t("compose.link")}
        className="w-full font-mono text-xs"
        readOnly
        value={link}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            toast.success(t("compose.copied"));
          }}
        >
          <CopyIcon aria-hidden="true" />
          {t("compose.copy")}
        </Button>
        {"share" in navigator ? (
          <Button
            onClick={async () => {
              await navigator
                .share({
                  text: t("compose.shareText", { about: sheet.about }),
                  url: link,
                })
                .catch(() => null);
            }}
          >
            <ShareIcon aria-hidden="true" />
            {t("compose.share")}
          </Button>
        ) : null}
        <Button render={<a aria-label={t("compose.mail")} href={mail} />}>
          <MailIcon aria-hidden="true" />
          {t("compose.mail")}
        </Button>
      </div>
      <p className="text-muted-foreground m-0 text-xs">
        {t("compose.linkHint", { count: link.length })}
      </p>
    </div>
  );
};

/** Writing a question sheet and opening the answers that come back. */
const Compose = () => {
  const { t } = useTranslation("memories");
  const locale = useLocale();
  const labels = useLabels();
  const snapshot = useSnapshot();
  const openAnswers = useOpenAnswers();
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  const [aboutId, setAboutId] = useState<string | undefined>();
  const about = [aboutId, home, snapshot.persons.keys().next().value].find(
    (id): id is string => id !== undefined && snapshot.persons.has(id)
  );
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [chosen, setChosen] = useState<ReadonlySet<QuestionId>>(
    new Set(FIRST_CHOSEN)
  );
  const [own, setOwn] = useState("");
  const [link, setLink] = useState<{
    url: string;
    sheet: QuestionSheet;
  } | null>(null);
  const aboutName = about ? labels.person(about, "short") : "";

  const build = async () => {
    const questions = [
      ...QUESTION_IDS.filter((id) => chosen.has(id)).map((id) => ({
        id,
        text: t(`questions.${id}`, { about: aboutName }),
      })),
      ...own
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text, index) => ({ id: `own-${index + 1}`, text })),
    ];
    const sheet: QuestionSheet = {
      about: about ? labels.person(about) : "",
      aboutId: about ?? null,
      from: from.trim(),
      lang: locale,
      questions,
      to: to.trim(),
      v: 1,
    };
    setLink({ sheet, url: answerPageUrl(await encodeSheet(sheet)) });
  };

  return (
    <Page
      actions={
        <Button onClick={openAnswers}>
          <FileInputIcon aria-hidden="true" />
          <ActionLabel>{t("compose.openAnswers")}</ActionLabel>
        </Button>
      }
      lead={
        about ? (
          <RootPersonButton
            label={t("compose.about")}
            onChange={(id) => {
              setAboutId(id);
              setLink(null);
            }}
            personId={about}
          />
        ) : undefined
      }
      stack
      title={t("title")}
    >
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <p className="m-0 text-base leading-relaxed">
            {t("compose.lead", { about: aboutName })}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t("compose.to")}
              onChange={(value) => {
                setTo(value);
                setLink(null);
              }}
              placeholder={t("compose.toPlaceholder")}
              value={to}
            />
            <TextField
              label={t("compose.from")}
              onChange={(value) => {
                setFrom(value);
                setLink(null);
              }}
              placeholder={t("compose.fromPlaceholder")}
              value={from}
            />
          </div>
          <fieldset className="border-border m-0 flex flex-col gap-2 rounded-xl border p-3">
            <legend className="px-1 text-xs font-medium">
              {t("compose.questions")}
            </legend>
            {QUESTION_IDS.map((id) => (
              <label
                className="flex items-start gap-2 text-sm"
                data-slot="label"
                key={id}
              >
                <Checkbox
                  checked={chosen.has(id)}
                  onCheckedChange={(checked: boolean | "indeterminate") => {
                    setChosen((current) => {
                      const next = new Set(current);
                      if (checked === true) {
                        next.add(id);
                      } else {
                        next.delete(id);
                      }
                      return next;
                    });
                    setLink(null);
                  }}
                >
                  <CheckboxIndicator />
                </Checkbox>
                {t(`questions.${id}`, { about: aboutName })}
              </label>
            ))}
          </fieldset>
          <TextAreaField
            label={t("compose.own")}
            onChange={(value) => {
              setOwn(value);
              setLink(null);
            }}
            placeholder={t("compose.ownPlaceholder")}
            value={own}
          />
        </div>
        <aside className="flex flex-col gap-3">
          <Button
            data-variant="solid"
            disabled={!(to.trim() && from.trim())}
            onClick={build}
          >
            <LinkIcon aria-hidden="true" />
            {t("compose.create")}
          </Button>
          {link ? <LinkBox link={link.url} sheet={link.sheet} /> : null}
          <p className="text-muted-foreground m-0 flex items-start gap-2 text-xs">
            <LockIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("compose.private")}
          </p>
          <ol className="text-muted-foreground m-0 flex flex-col gap-1 ps-4 text-xs">
            <li>{t("compose.step1")}</li>
            <li>{t("compose.step2")}</li>
            <li>{t("compose.step3")}</li>
          </ol>
        </aside>
      </div>
    </Page>
  );
};

/**
 * "Erinnerungen einsammeln" (prototype): `#/memories` writes a question
 * sheet and opens returned answers; `#/memories/answers/edit` shows them as
 * a draft that Save turns into notes, a citation and pictures.
 */
export const MemoriesView = () => {
  const route = useRoute();
  const editing = route.view === "memories" && route.edit === true;
  return editing ? <AnswersPage /> : <Compose />;
};
