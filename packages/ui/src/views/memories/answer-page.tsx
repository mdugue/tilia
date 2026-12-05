import { Button } from "@ui-sdk/react/button";
import { ImagePlusIcon, LockIcon, SendIcon, XIcon } from "lucide-react";
import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { TextAreaField, TextField } from "../../components/editors/form-parts";
import { initI18n, useTranslation } from "../../i18n";
import { decodeSheet } from "./sheet";
import type { AnswerFile, AnswerPhoto, QuestionSheet } from "./sheet";

const LONG_SIDE = 1600;
const JPEG_QUALITY = 0.85;
const DATA_URL_PREFIX = /^data:[^,]*,/u;
const UNSAFE_NAME = /[^\p{L}\p{N} _-]+/gu;
const EXTENSION = /\.[^.]+$/u;

/** A picture made smaller, so the answers stay a file one can send. */
const shrink = async (file: File): Promise<AnswerPhoto> => {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const data = canvas
    .toDataURL("image/jpeg", JPEG_QUALITY)
    .replace(DATA_URL_PREFIX, "");
  return {
    data,
    name: file.name.replace(EXTENSION, ".jpg"),
    type: "image/jpeg",
  };
};

/** Hands the file on: the system's share sheet where there is one, else a download. */
const handOver = async (file: File): Promise<"shared" | "saved"> => {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return "shared";
    } catch {
      // Closed without choosing: a download still gives the file.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
  return "saved";
};

const Answering = ({ sheet }: { sheet: QuestionSheet }) => {
  const { t } = useTranslation("memories");
  const [name, setName] = useState(sheet.to);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<AnswerPhoto[]>([]);
  const [done, setDone] = useState<"shared" | "saved" | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const addPhotos = async (files: File[]) => {
    const shrunk = await Promise.all(files.map(shrink));
    setPhotos((current) => [...current, ...shrunk]);
  };
  const answered = Object.values(answers).filter(
    (text) => text.trim() !== ""
  ).length;

  const finish = async () => {
    const result: AnswerFile = {
      answeredBy: name.trim() || sheet.to,
      answeredOn: new Date().toISOString().slice(0, 10),
      answers: sheet.questions.map((question) => ({
        id: question.id,
        text: answers[question.id] ?? "",
      })),
      kind: "urahn-answers",
      photos,
      sheet,
      v: 1,
    };
    const fileName = `${t("answer.fileName", { name: result.answeredBy }).replaceAll(UNSAFE_NAME, "")}.json`;
    const file = new File([JSON.stringify(result)], fileName, {
      type: "application/json",
    });
    setDone(await handOver(file));
  };

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-10 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
      <header className="flex flex-col gap-2">
        <p className="text-muted-foreground m-0 text-sm">
          {t("answer.kicker", { from: sheet.from })}
        </p>
        <h1 className="font-display m-0 text-3xl leading-tight">
          {t("answer.title", { about: sheet.about })}
        </h1>
        <p className="m-0 text-base leading-relaxed">
          {t("answer.intro", { about: sheet.about, from: sheet.from })}
        </p>
        <p className="text-muted-foreground m-0 flex items-start gap-2 text-sm">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t("answer.private", { from: sheet.from })}
        </p>
      </header>
      <TextField label={t("answer.yourName")} onChange={setName} value={name} />
      {sheet.questions.map((question, index) => (
        <TextAreaField
          key={question.id}
          label={`${index + 1}. ${question.text}`}
          onChange={(text) => {
            setAnswers((current) => ({ ...current, [question.id]: text }));
          }}
          rows={4}
          value={answers[question.id] ?? ""}
        />
      ))}
      <section className="flex flex-col gap-2">
        <h2 className="m-0 text-sm font-medium">{t("answer.photos")}</h2>
        <p className="text-muted-foreground m-0 text-sm">
          {t("answer.photosHint")}
        </p>
        {photos.length > 0 ? (
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4">
            {photos.map((photo, index) => (
              <li className="relative" key={`${photo.name}:${index}`}>
                <img
                  alt={photo.name}
                  className="aspect-square w-full rounded-lg object-cover"
                  src={`data:${photo.type};base64,${photo.data}`}
                />
                <Button
                  aria-label={t("answer.removePhoto", { name: photo.name })}
                  className="absolute end-1 top-1"
                  data-variant="solid"
                  onClick={() => {
                    setPhotos((current) =>
                      current.filter((_, at) => at !== index)
                    );
                  }}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <input
          accept="image/*"
          className="sr-only"
          multiple
          onChange={(event) => {
            const files = [...(event.currentTarget.files ?? [])];
            void addPhotos(files);
          }}
          ref={picker}
          tabIndex={-1}
          type="file"
        />
        <div>
          <Button
            onClick={() => {
              picker.current?.click();
            }}
          >
            <ImagePlusIcon aria-hidden="true" />
            {t("answer.addPhotos")}
          </Button>
        </div>
      </section>
      <footer className="border-border flex flex-col gap-3 border-t pt-5">
        <Button
          className="self-start"
          data-variant="solid"
          disabled={answered === 0 && photos.length === 0}
          onClick={finish}
        >
          <SendIcon aria-hidden="true" />
          {t("answer.finish")}
        </Button>
        <p className="text-muted-foreground m-0 text-sm">
          {done
            ? t(`answer.done.${done}`, { from: sheet.from })
            : t("answer.finishHint", { from: sheet.from })}
        </p>
      </footer>
    </main>
  );
};

const Unreadable = () => {
  const { t } = useTranslation("memories");
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-2 px-5 py-16">
      <h1 className="font-display m-0 text-2xl">{t("answer.unreadable")}</h1>
      <p className="text-muted-foreground m-0">{t("answer.unreadableHint")}</p>
    </main>
  );
};

const AnswerPage = ({ sheet }: { sheet: QuestionSheet | null }) => {
  useEffect(() => {
    document.title = sheet ? sheet.about : "Urahn";
  }, [sheet]);
  return sheet ? <Answering sheet={sheet} /> : <Unreadable />;
};

/**
 * The page a relative opens from a question sheet link (`answer.html#…`).
 * It needs no project and stores nothing: the sheet comes from the link,
 * the answers leave as a file the relative passes on.
 */
export const startAnswerPage = async (container: Element): Promise<void> => {
  const sheet = await decodeSheet(globalThis.location.hash.slice(1));
  await initI18n(sheet?.lang);
  createRoot(container).render(
    <StrictMode>
      <AnswerPage sheet={sheet} />
    </StrictMode>
  );
};
