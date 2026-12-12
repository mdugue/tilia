import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  addCitation,
  addNote,
  addSource,
  linkMedia,
  META_KEYS,
  parseDate,
} from "@urahn/core";
import type { Tx } from "@urahn/core";
import { ImageDownIcon, MessageCircleQuestionIcon } from "lucide-react";
import { useState } from "react";
import { create } from "zustand";

import { ActionBar } from "../../components/action-bar";
import { useChangesLine, useEditSession } from "../../components/edit-session";
import type { FieldDraft } from "../../components/edit-session";
import { Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useLocale, useTranslation } from "../../i18n";
import { useDraftDiff, useSnapshot } from "../../state/app";
import { EmptyState } from "../empty-state";
import { useTakeIn } from "../media/take-in";
import { photoBytes } from "./sheet";
import type { AnswerFile } from "./sheet";

/** The answers file being looked at; kept outside the page so it survives a reload of the view. */
export const useAnswers = create<{ file: AnswerFile | null }>(() => ({
  file: null,
}));

interface Answered {
  id: string;
  question: string;
  text: string;
}

const answeredOf = (file: AnswerFile): Answered[] =>
  file.sheet.questions.flatMap((question) => {
    const text =
      file.answers.find((answer) => answer.id === question.id)?.text.trim() ??
      "";
    return text ? [{ id: question.id, question: question.text, text }] : [];
  });

interface WriteInput {
  file: AnswerFile;
  personId: string;
  taken: readonly Answered[];
  sourceTitle: string;
}

/**
 * Stores what was taken: the conversation as an oral source, the whole
 * text as one citation on the person, and every answer as a note of its
 * own, so it can be found and edited on its own.
 */
const writeAnswers = (
  tx: Tx,
  { file, personId, taken, sourceTitle }: WriteInput
): void => {
  if (taken.length === 0) {
    return;
  }
  const target = { id: personId, kind: "person" as const };
  const sourceId = addSource(tx, {
    author: file.answeredBy,
    title: sourceTitle,
    type: "oral",
  });
  addCitation(tx, {
    date: parseDate(file.answeredOn),
    sourceId,
    targets: [target],
    transcription: taken
      .map((answer) => `${answer.question}\n${answer.text}`)
      .join("\n\n"),
  });
  for (const answer of taken) {
    addNote(tx, target, `${answer.question}\n\n${answer.text}`);
  }
};

const AnswerCard = ({
  answer,
  checked,
  onCheck,
}: {
  answer: Answered;
  checked: boolean;
  onCheck: (checked: boolean) => void;
}) => {
  const { t } = useTranslation("memories");
  return (
    <li className="border-border flex flex-col gap-2 rounded-xl border p-4">
      <p className="text-muted-foreground m-0 text-sm">{answer.question}</p>
      <p className="m-0 text-base leading-relaxed whitespace-pre-line">
        {answer.text}
      </p>
      <label className="flex items-center gap-2 text-sm" data-slot="label">
        <Checkbox
          checked={checked}
          onCheckedChange={(next: boolean | "indeterminate") => {
            onCheck(next === true);
          }}
        >
          <CheckboxIndicator />
        </Checkbox>
        {t("answers.take")}
      </label>
    </li>
  );
};

const Answers = ({ file }: { file: AnswerFile }) => {
  const { t } = useTranslation("memories");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const takeIn = useTakeIn();
  const answered = answeredOf(file);
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  const [chosenPerson, setChosenPerson] = useState<string | null>(null);
  const personId =
    [chosenPerson, file.sheet.aboutId, home].find(
      (id): id is string => typeof id === "string" && snapshot.persons.has(id)
    ) ?? "";
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const [photosTaken, setPhotosTaken] = useState(false);
  const taken = answered.filter((answer) => !skipped.has(answer.id));
  const day = new Date(`${file.answeredOn}T12:00:00`).toLocaleDateString(
    locale,
    { dateStyle: "long" }
  );
  const sourceTitle = t("answers.sourceTitle", {
    date: day,
    name: file.answeredBy,
  });
  const fields: FieldDraft = {
    // One change per answer taken; its source and citation come with it.
    changes: taken.length,
    write: (tx) => {
      writeAnswers(tx, { file, personId, sourceTitle, taken });
    },
  };
  const changes = useDraftDiff().size + fields.changes;
  const actions = useEditSession({
    active: true,
    back: () => ({ view: "memories" }),
    changes,
    fields,
  });
  const status = useChangesLine(changes);

  const takePhotos = async () => {
    await takeIn(
      file.photos.map((photo) => ({
        bytes: photoBytes(photo),
        mimeType: photo.type,
        name: photo.name,
      })),
      (tx, mediaIds) => {
        for (const mediaId of mediaIds) {
          linkMedia(tx, mediaId, { id: personId, kind: "person" });
        }
      }
    );
    setPhotosTaken(true);
  };

  return (
    <Page
      actions={<ActionBar actions={actions} label={t("answers.title")} />}
      lead={
        personId ? (
          <RootPersonButton
            label={t("answers.person")}
            onChange={setChosenPerson}
            personId={personId}
          />
        ) : undefined
      }
      stack
      subtitle={changes > 0 ? status : undefined}
      title={t("answers.title", { name: file.answeredBy })}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <p className="m-0 text-base leading-relaxed">
          {t("answers.lead", {
            about: file.sheet.about,
            count: answered.length,
            name: file.answeredBy,
          })}
        </p>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {answered.map((answer) => (
            <AnswerCard
              answer={answer}
              checked={!skipped.has(answer.id)}
              key={answer.id}
              onCheck={(checked) => {
                setSkipped((current) => {
                  const next = new Set(current);
                  if (checked) {
                    next.delete(answer.id);
                  } else {
                    next.add(answer.id);
                  }
                  return next;
                });
              }}
            />
          ))}
        </ul>
        {file.photos.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h2 className="m-0 text-sm font-medium">
              {t("answers.photos", { count: file.photos.length })}
            </h2>
            <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
              {file.photos.map((photo, index) => (
                <li key={`${photo.name}:${index}`}>
                  <img
                    alt={photo.name}
                    className="aspect-square w-full rounded-lg object-cover"
                    src={`data:${photo.type};base64,${photo.data}`}
                  />
                </li>
              ))}
            </ul>
            <div>
              <Button disabled={photosTaken || !personId} onClick={takePhotos}>
                <ImageDownIcon aria-hidden="true" />
                {photosTaken
                  ? t("answers.photosTaken")
                  : t("answers.takePhotos")}
              </Button>
            </div>
          </section>
        ) : null}
        <p className="text-muted-foreground m-0 text-sm">
          {t("answers.saveHint", { source: sourceTitle })}
        </p>
      </div>
    </Page>
  );
};

/** `#/memories/answers/edit`: the answers that came back, as a draft. */
export const AnswersPage = () => {
  const { t } = useTranslation("memories");
  const file = useAnswers((state) => state.file);
  if (!file) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("answers.noneHint")}
          icon={<MessageCircleQuestionIcon />}
          title={t("answers.none")}
        />
      </Page>
    );
  }
  return <Answers file={file} />;
};
