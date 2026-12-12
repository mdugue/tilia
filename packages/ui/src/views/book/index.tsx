import { Button } from "@ui-sdk/react/button";
import { META_KEYS, planAncestorBook } from "@urahn/core";
import { BookHeartIcon, PencilLineIcon, PrinterIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { OptionSelect } from "../../components/editors/form-parts";
import { ActionLabel, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { PrintSheet, printNow } from "../../components/print";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { EmptyState } from "../empty-state";
import { setBookStyle, useBookText } from "./adjust";
import { BookPages } from "./pages";
import type { BookFont } from "./pages";

const GENERATION_CHOICES = ["3", "4", "5", "6", "7", "8"] as const;
type GenerationChoice = (typeof GENERATION_CHOICES)[number];

/**
 * The family book (prototype): the ancestors of one person as a book with
 * a life told in prose for everyone, printed or saved as a PDF through the
 * system's print dialog.
 */
export const BookView = () => {
  const { t } = useTranslation("book");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const route = useRoute();
  const [generations, setGenerations] = useState<GenerationChoice>("5");
  const [font, setFont] = useState<BookFont>("serif");
  const [adjusting, setAdjusting] = useState(false);
  const { style } = useBookText();
  const hintFor = (on: boolean, language: string): string => {
    if (on) {
      return t("adjust.hint");
    }
    return language === "de" || language === "en"
      ? t("hint")
      : t("hintEnglish");
  };
  const routed = route.view === "book" ? route.id : undefined;
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  const rootId = [routed, home, snapshot.persons.keys().next().value].find(
    (id): id is string => id !== undefined && snapshot.persons.has(id)
  );
  const plan = useMemo(
    () =>
      rootId ? planAncestorBook(snapshot, rootId, Number(generations)) : null,
    [snapshot, rootId, generations]
  );

  if (!(rootId && plan)) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("emptyHint")}
          icon={<BookHeartIcon />}
          title={t("empty")}
        />
      </Page>
    );
  }

  return (
    <Page
      actions={
        <>
          <Button
            aria-pressed={adjusting}
            data-variant="ghost"
            onClick={() => {
              setAdjusting((now) => !now);
            }}
          >
            <PencilLineIcon aria-hidden="true" />
            <ActionLabel>{t("adjust.toggle")}</ActionLabel>
          </Button>
          <Button data-variant="solid" onClick={printNow}>
            <PrinterIcon aria-hidden="true" />
            <ActionLabel>{t("print")}</ActionLabel>
          </Button>
        </>
      }
      lead={
        <RootPersonButton
          label={t("forWhom")}
          onChange={(id) => {
            navigate({ id, view: "book" }, { replace: true });
          }}
          personId={rootId}
        />
      }
      stack
      title={t("title")}
      toolbar={
        <div className="flex flex-wrap items-end gap-3">
          <OptionSelect
            label={t("options.generations")}
            onChange={setGenerations}
            options={GENERATION_CHOICES.map((value) => ({
              label: t("options.generationCount", { count: Number(value) }),
              value,
            }))}
            value={generations}
          />
          <OptionSelect
            label={t("options.font")}
            onChange={setFont}
            options={[
              { label: t("options.serif"), value: "serif" },
              { label: t("options.sans"), value: "sans" },
            ]}
            value={font}
          />
          <OptionSelect
            label={t("options.tone")}
            onChange={(tone) => {
              setBookStyle({ plain: tone === "plain" });
            }}
            options={[
              { label: t("options.story"), value: "story" },
              { label: t("options.plain"), value: "plain" },
            ]}
            value={style.plain ? "plain" : "story"}
          />
          <OptionSelect
            label={t("options.history")}
            onChange={(history) => {
              setBookStyle({ history: history === "yes" });
            }}
            options={[
              { label: t("options.historyYes"), value: "yes" },
              { label: t("options.historyNo"), value: "no" },
            ]}
            value={style.history === false || style.plain ? "no" : "yes"}
          />
          <OptionSelect
            label={t("options.numbers")}
            onChange={(numbers) => {
              setBookStyle({ numbers: numbers === "yes" });
            }}
            options={[
              { label: t("options.numbersYes"), value: "yes" },
              { label: t("options.numbersNo"), value: "no" },
            ]}
            value={style.numbers === false ? "no" : "yes"}
          />
          <p className="text-muted-foreground m-0 max-w-md text-xs">
            {hintFor(adjusting, locale)}
          </p>
        </div>
      }
    >
      <div className="book-desk">
        <BookPages
          adjusting={adjusting}
          font={font}
          locale={locale}
          plan={plan}
          snapshot={snapshot}
        />
      </div>
      <PrintSheet margin="18mm 20mm 20mm" page="A4">
        <BookPages
          font={font}
          locale={locale}
          plan={plan}
          printed
          snapshot={snapshot}
        />
      </PrintSheet>
    </Page>
  );
};
