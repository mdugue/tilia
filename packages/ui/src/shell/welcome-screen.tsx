import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { usePreference } from "@ui-sdk/react/preferences";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  FileUpIcon,
  FlaskConicalIcon,
  FolderIcon,
  HardDriveIcon,
  NetworkIcon,
  PlusIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { LOCALES, setLocale, useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { run } from "../lib/run";
import { pickAndImport, useApp, usePlatform } from "../state/app";
import { welcomePreference } from "../state/settings";
import { useStorageKind, useStoragePersisted } from "../state/storage";
import type { StorageKind } from "../state/storage";
import { closeWelcome } from "../state/ui";
import { Logo } from "./logo";
import {
  CreateProjectDialog,
  DemoProgress,
  useDemoLoader,
} from "./project-actions";

const isLocale = (value: unknown): value is Locale =>
  LOCALES.some((locale) => locale === value);

const STORAGE_ICON: Record<StorageKind, LucideIcon> = {
  browser: HardDriveIcon,
  desktop: FolderIcon,
  memory: TriangleAlertIcon,
};

interface PointProps {
  icon: LucideIcon;
  title: string;
  tone?: "accent" | "warning";
  children: ReactNode;
}

/** One of the few things worth knowing before the first project. */
const Point = ({
  icon: Icon,
  title,
  tone = "accent",
  children,
}: PointProps) => (
  <li className="flex gap-4">
    <span
      aria-hidden="true"
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
        tone === "warning"
          ? "bg-warning-soft text-warning"
          : "bg-accent-soft text-accent"
      }`}
    >
      <Icon className="size-5" />
    </span>
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="text-muted-foreground flex flex-col gap-1.5 text-sm leading-relaxed text-pretty">
        {children}
      </div>
    </div>
  </li>
);

interface StartOptionProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onSelect: () => void;
}

const StartOption = ({
  icon: Icon,
  title,
  description,
  onSelect,
}: StartOptionProps) => (
  <button
    className="bg-elevated shadow-soft hover:bg-muted flex w-full items-start gap-3 rounded-2xl p-4 text-left sm:flex-col"
    onClick={onSelect}
    type="button"
  >
    <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="font-medium">{title}</span>
      <span className="text-muted-foreground text-xs leading-relaxed">
        {description}
      </span>
    </span>
  </button>
);

const LanguageSwitch = () => {
  const { t } = useTranslation("welcome");
  const locale = useLocale();
  return (
    <SegmentedControl
      aria-label={t("language")}
      onValueChange={(next: string | null) => {
        if (isLocale(next)) {
          void setLocale(next);
        }
      }}
      value={locale}
    >
      <SegmentedControlIndicator />
      {LOCALES.map((option) => (
        <SegmentedControlItem key={option} value={option}>
          {t(`settings:language.${option}`)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};

/** Where the data lives, in the words that fit this device and browser. */
const DataPoint = () => {
  const { t } = useTranslation("welcome");
  const platform = usePlatform();
  const storage = useStorageKind();
  const persisted = useStoragePersisted();
  const inBrowser = storage === "browser";
  return (
    <Point
      icon={STORAGE_ICON[storage]}
      title={t("data.title")}
      tone={storage === "memory" ? "warning" : "accent"}
    >
      <p>{t(`data.${storage}`)}</p>
      {inBrowser && persisted === true ? <p>{t("data.persisted")}</p> : null}
      {inBrowser && persisted === false ? <p>{t("data.evictable")}</p> : null}
      {platform.kind === "web" && platform.supportsFolders ? (
        <p>{t("data.folderTip")}</p>
      ) : null}
    </Point>
  );
};

/**
 * First-start introduction: what Tilia is, where the data lives, why a
 * project file is worth saving, and the ways to begin. Never forced: every
 * option and the button at the end lead out of it.
 */
export const WelcomeScreen = () => {
  const { t } = useTranslation("welcome");
  const storage = useStorageKind();
  const hasProject = useApp((state) => state.phase === "ready");
  const opening = useApp((state) => state.phase === "opening");
  const { value: choice } = usePreference(welcomePreference);
  const [again, setAgain] = useState(choice === "always");
  const [creating, setCreating] = useState(false);
  const leave = () => {
    closeWelcome(again);
  };
  const demo = useDemoLoader(leave);
  const busy = opening || demo.progress !== null;

  return (
    <main
      className="tilia-scroll bg-background h-full"
      data-drag-region
      data-slot="welcome-screen"
    >
      <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-10 px-5 py-10 sm:px-6 md:py-16">
        <header className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <Logo className="size-12" />
            <LanguageSwitch />
          </div>
          <div>
            <h1 className="text-4xl leading-none font-semibold tracking-tight sm:text-5xl">
              {t("title")}
            </h1>
            <p className="text-muted-foreground mt-3 text-lg text-pretty">
              {t("lead")}
            </p>
          </div>
        </header>

        <ul className="flex flex-col gap-6">
          <Point icon={NetworkIcon} title={t("about.title")}>
            <p>{t("about.body")}</p>
          </Point>
          <DataPoint />
          <Point icon={ShieldCheckIcon} title={t("backup.title")}>
            <p>{t(`backup.${storage}`)}</p>
            <p className="text-foreground text-xs font-medium">
              {t("backup.where")}
            </p>
          </Point>
        </ul>

        <section
          aria-busy={busy}
          aria-labelledby="welcome-begin"
          className="flex flex-col gap-3"
        >
          <h2 className="text-xl font-semibold" id="welcome-begin">
            {t("begin.title")}
          </h2>
          {demo.progress === null ? (
            <div
              className={`flex flex-col gap-3 ${busy ? "pointer-events-none opacity-60" : ""}`}
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <StartOption
                  description={t("begin.create.description")}
                  icon={PlusIcon}
                  onSelect={() => {
                    setCreating(true);
                  }}
                  title={t("begin.create.title")}
                />
                <StartOption
                  description={t("begin.demo.description")}
                  icon={FlaskConicalIcon}
                  onSelect={() => {
                    void demo.load("small");
                  }}
                  title={t("begin.demo.title")}
                />
                <StartOption
                  description={t("begin.import.description")}
                  icon={FileUpIcon}
                  onSelect={() => {
                    void run(async () => {
                      if (await pickAndImport()) {
                        leave();
                      }
                    });
                  }}
                  title={t("begin.import.title")}
                />
              </div>
              <div>
                <Button
                  className="text-muted-foreground"
                  data-variant="ghost"
                  onClick={async () => {
                    await demo.load("large");
                  }}
                >
                  {t("begin.demo.large")}
                </Button>
              </div>
            </div>
          ) : (
            <DemoProgress progress={demo.progress} />
          )}
        </section>

        <footer className="border-border mt-auto flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={again}
                onCheckedChange={(checked: boolean | "indeterminate") => {
                  setAgain(checked === true);
                }}
              >
                <CheckboxIndicator />
              </Checkbox>
              {t("again.label")}
            </label>
            <p className="text-muted-foreground text-xs">{t("again.hint")}</p>
          </div>
          <Button
            className="shrink-0"
            data-variant="solid"
            disabled={busy}
            onClick={leave}
          >
            {t(hasProject ? "dismiss.project" : "dismiss.start")}
          </Button>
        </footer>
      </div>
      <CreateProjectDialog
        onCreated={leave}
        onOpenChange={setCreating}
        open={creating}
      />
    </main>
  );
};
